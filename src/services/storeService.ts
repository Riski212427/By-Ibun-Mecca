import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, OWNER_EMAIL } from '../lib/firebase';
import { DEFAULT_STORE_SETTINGS } from '../data/sampleProducts';
import {
  normalizeWhatsappNumber,
  sanitizeProductInput,
  validateProductInput,
  validateStoreSettings,
} from '../lib/validation';
import { Product, ProductCategory, ProductFormInput, StoreSettings } from '../types';

const PRODUCTS_PATH = 'products';
const SETTINGS_PATH = 'settings';
const STORE_DOC_ID = 'store';
const ADMINS_PATH = 'admins';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  return Date.now();
}

function mapDocToProduct(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : '',
    category: (typeof data.category === 'string' ? data.category : 'Unisex') as ProductCategory,
    ageRange: typeof data.ageRange === 'string' ? data.ageRange : '1–5 Tahun',
    price: typeof data.price === 'number' ? data.price : 0,
    stock: typeof data.stock === 'number' ? data.stock : 0,
    description: typeof data.description === 'string' ? data.description : '',
    material: typeof data.material === 'string' ? data.material : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    sizes: Array.isArray(data.sizes)
      ? data.sizes.filter((s): s is string => typeof s === 'string')
      : ['All Size'],
    colors: Array.isArray(data.colors)
      ? data.colors.filter((c): c is string => typeof c === 'string')
      : ['Default'],
    isFeatured: Boolean(data.isFeatured),
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchProducts(): Promise<Product[]> {
  try {
    // Include where('price', '>', 0) to satisfy Firestore Query Enforcer rule without needing composite indexes
    const q = query(collection(db, PRODUCTS_PATH), where('price', '>', 0), limit(60));
    const snapshot = await getDocs(q);
    const list = snapshot.docs.map((snap) =>
      mapDocToProduct(snap.id, snap.data() as Record<string, unknown>),
    );
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_PATH);
  }
}

export async function createProduct(input: ProductFormInput, uid: string): Promise<string> {
  const sanitized = sanitizeProductInput(input);
  const validationError = validateProductInput(sanitized);
  if (validationError) {
    throw new Error(validationError);
  }

  const ref = doc(collection(db, PRODUCTS_PATH));
  try {
    await setDoc(ref, {
      ...sanitized,
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${PRODUCTS_PATH}/${ref.id}`);
  }
}

export async function updateProduct(
  productId: string,
  input: ProductFormInput,
  uid: string,
): Promise<void> {
  const sanitized = sanitizeProductInput(input);
  const validationError = validateProductInput(sanitized);
  if (validationError) {
    throw new Error(validationError);
  }

  const ref = doc(db, PRODUCTS_PATH, productId);
  try {
    await updateDoc(ref, {
      ...sanitized,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PRODUCTS_PATH}/${productId}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const ref = doc(db, PRODUCTS_PATH, productId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${PRODUCTS_PATH}/${productId}`);
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = `${SETTINGS_PATH}/${STORE_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, SETTINGS_PATH, STORE_DOC_ID));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    const data = snap.data() as Record<string, unknown>;
    return {
      storeName:
        typeof data.storeName === 'string' && data.storeName.trim()
          ? data.storeName
          : DEFAULT_STORE_SETTINGS.storeName,
      whatsappNumber:
        typeof data.whatsappNumber === 'string' && data.whatsappNumber.trim()
          ? data.whatsappNumber
          : DEFAULT_STORE_SETTINGS.whatsappNumber,
      tagline:
        typeof data.tagline === 'string' ? data.tagline : DEFAULT_STORE_SETTINGS.tagline,
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
      updatedAtMs: toMillis(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: StoreSettings, uid: string): Promise<StoreSettings> {
  const normalized: StoreSettings = {
    storeName: settings.storeName.trim().slice(0, 60),
    whatsappNumber: normalizeWhatsappNumber(settings.whatsappNumber),
    tagline: settings.tagline.trim().slice(0, 120),
  };
  const validationError = validateStoreSettings(normalized);
  if (validationError) {
    throw new Error(validationError);
  }

  const path = `${SETTINGS_PATH}/${STORE_DOC_ID}`;
  try {
    await setDoc(doc(db, SETTINGS_PATH, STORE_DOC_ID), {
      storeName: normalized.storeName,
      whatsappNumber: normalized.whatsappNumber,
      tagline: normalized.tagline,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    return { ...normalized, updatedBy: uid, updatedAtMs: Date.now() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIsUserAdmin(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean,
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === OWNER_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, ADMINS_PATH, uid));
    return snap.exists();
  } catch {
    return false;
  }
}
