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
import {
  createSecondaryAuthUser,
  db,
  handleFirestoreError,
  isValidUsername,
  loginIdentifierToEmail,
  normalizeUsername,
  OperationType,
  OWNER_EMAIL,
  withTimeout,
} from '../lib/firebase';
import { DEFAULT_STORE_SETTINGS } from '../data/sampleProducts';
import {
  normalizeWhatsappNumber,
  sanitizeProductInput,
  validateProductInput,
  validateStoreSettings,
} from '../lib/validation';
import { AdminAccount, Product, ProductCategory, ProductFormInput, StoreSettings } from '../types';

const PRODUCTS_PATH = 'products';
const SETTINGS_PATH = 'settings';
const STORE_DOC_ID = 'store';
const ADMINS_PATH = 'admins';
const WRITE_TIMEOUT_MS = 15000;
const WRITE_TIMEOUT_MESSAGE =
  'Koneksi ke database melebihi batas waktu (timeout). Periksa koneksi internet dan pastikan konfigurasi database (firestoreDatabaseId) serta aturan keamanan Firestore sudah sesuai.';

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
    await withTimeout(
      setDoc(ref, {
        ...sanitized,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      WRITE_TIMEOUT_MS,
      WRITE_TIMEOUT_MESSAGE,
    );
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
    await withTimeout(
      updateDoc(ref, {
        ...sanitized,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      }),
      WRITE_TIMEOUT_MS,
      WRITE_TIMEOUT_MESSAGE,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PRODUCTS_PATH}/${productId}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const ref = doc(db, PRODUCTS_PATH, productId);
  try {
    await withTimeout(deleteDoc(ref), WRITE_TIMEOUT_MS, WRITE_TIMEOUT_MESSAGE);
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
    await withTimeout(
      setDoc(doc(db, SETTINGS_PATH, STORE_DOC_ID), {
        storeName: normalized.storeName,
        whatsappNumber: normalized.whatsappNumber,
        tagline: normalized.tagline,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      }),
      WRITE_TIMEOUT_MS,
      WRITE_TIMEOUT_MESSAGE,
    );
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
  if (emailVerified && email && email.toLowerCase() === OWNER_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, ADMINS_PATH, uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminAccounts(): Promise<AdminAccount[]> {
  try {
    const q = query(collection(db, ADMINS_PATH), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((snap) => {
        const data = snap.data() as Record<string, unknown>;
        return {
          id: snap.id,
          email: typeof data.email === 'string' ? data.email : '',
          username: typeof data.username === 'string' ? data.username : undefined,
          role: 'admin' as const,
          addedBy: typeof data.addedBy === 'string' ? data.addedBy : '',
          addedAtMs: toMillis(data.addedAt),
        };
      })
      .sort((a, b) => b.addedAtMs - a.addedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMINS_PATH);
  }
}

export async function createAdminAccount(
  rawUsername: string,
  password: string,
  ownerUid: string,
): Promise<AdminAccount> {
  const cleanUsername = normalizeUsername(rawUsername);
  if (!isValidUsername(cleanUsername)) {
    throw new Error(
      'Username harus 3–32 karakter (hanya huruf kecil, angka, titik, underscore, atau strip).',
    );
  }
  if (password.length < 6) {
    throw new Error('Kata sandi minimal 6 karakter.');
  }

  const authEmail = loginIdentifierToEmail(cleanUsername);
  let newUid: string;
  try {
    newUid = await withTimeout(
      createSecondaryAuthUser(authEmail, password),
      WRITE_TIMEOUT_MS,
      'Pembuatan akun melebihi batas waktu. Periksa koneksi internet dan coba lagi.',
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('melebihi batas waktu')
    ) {
      throw error;
    }
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code: unknown }).code)
        : '';
    if (code === 'auth/email-already-in-use') {
      throw new Error(
        'Username tersebut sudah terdaftar di autentikasi. Coba username lain (misalnya tambahkan angka).',
      );
    }
    if (code === 'auth/weak-password') {
      throw new Error('Kata sandi terlalu lemah. Gunakan minimal 6 karakter.');
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'Login Email/Password belum diaktifkan di pengaturan Firebase Authentication.',
      );
    }
    throw new Error('Gagal membuat akun admin baru. Silakan coba lagi.');
  }

  const path = `${ADMINS_PATH}/${newUid}`;
  try {
    await withTimeout(
      setDoc(doc(db, ADMINS_PATH, newUid), {
        email: authEmail,
        username: cleanUsername,
        role: 'admin',
        addedBy: ownerUid,
        addedAt: serverTimestamp(),
      }),
      WRITE_TIMEOUT_MS,
      WRITE_TIMEOUT_MESSAGE,
    );
    return {
      id: newUid,
      email: authEmail,
      username: cleanUsername,
      role: 'admin',
      addedBy: ownerUid,
      addedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAdminAccount(adminId: string): Promise<void> {
  const path = `${ADMINS_PATH}/${adminId}`;
  try {
    await withTimeout(
      deleteDoc(doc(db, ADMINS_PATH, adminId)),
      WRITE_TIMEOUT_MS,
      WRITE_TIMEOUT_MESSAGE,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
