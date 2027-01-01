import { deleteApp, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const OWNER_EMAIL = 'riskiromdoni24@gmail.com';
export const USERNAME_EMAIL_DOMAIN = 'admin.byibunmecca.local';
export const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/;

const app = initializeApp(firebaseConfig);
const databaseId = firebaseConfig.firestoreDatabaseId?.trim();
export const db = initializeFirestore(
  app,
  { experimentalAutoDetectLongPolling: true },
  databaseId && databaseId !== '(default)' ? databaseId : undefined,
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_PATTERN.test(normalizeUsername(raw));
}

export function isUsernameAuthEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase().endsWith(`@${USERNAME_EMAIL_DOMAIN}`);
}

export function loginIdentifierToEmail(identifier: string): string {
  const cleaned = identifier.trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned.includes('@')) return cleaned;
  return `${cleaned}@${USERNAME_EMAIL_DOMAIN}`;
}

export function displayAdminIdentity(
  email: string | null | undefined,
  username?: string,
): string {
  if (username && username.trim()) return username.trim();
  if (!email) return 'Admin';
  if (isUsernameAuthEmail(email)) {
    return email.slice(0, email.indexOf('@'));
  }
  return email;
}

/**
 * Creates a Firebase Auth user on a short-lived secondary app instance so the
 * currently logged-in owner session in `auth` is never interrupted.
 */
export async function createSecondaryAuthUser(
  email: string,
  password: string,
): Promise<string> {
  const secondaryApp = initializeApp(firebaseConfig, `admin-creator-${Date.now()}`);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const credential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    return credential.user.uid;
  } finally {
    try {
      await signOut(secondaryAuth);
    } catch {
      // Ignore cleanup sign-out errors
    }
    try {
      await deleteApp(secondaryApp);
    } catch {
      // Ignore cleanup deleteApp errors
    }
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
