import { auth } from '../firebase/config';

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
  path: string | null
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

export interface StoredAdminSecurityConfig {
  passwordHash?: string;
  passwordSalt?: string;
  pinHash: string;
  pinSalt: string;
  iterations: number;
  algorithm: 'PBKDF2-SHA256';
}

export const ADMIN_PIN_COLLECTION = 'admin_security';
export const ADMIN_PIN_DOC_ID = 'pin_config';
export const ADMIN_PIN_DOC_PATH = `${ADMIN_PIN_COLLECTION}/${ADMIN_PIN_DOC_ID}`;
export const PIN_PBKDF2_ITERATIONS = 120000;
export const ADMIN_PIN_REGEX = /^\d{4,6}$/;
export const ADMIN_PASSWORD_MIN_LENGTH = 8;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  const bufA = hexToBytes(a);
  const bufB = hexToBytes(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

async function deriveSecretHashHex(
  secret: string,
  saltBytes: Uint8Array,
  iterations: number
): Promise<string> {
  if (!window.crypto?.subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

export function isValidPinFormat(pin: string): boolean {
  return ADMIN_PIN_REGEX.test(pin);
}

export function isValidPasswordFormat(password: string): boolean {
  return typeof password === 'string' && password.trim().length >= ADMIN_PASSWORD_MIN_LENGTH;
}

export async function createSaltedCredentialsHash(
  password: string,
  pin: string
): Promise<Required<StoredAdminSecurityConfig>> {
  if (!isValidPasswordFormat(password)) {
    throw new Error(`Admin password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters long.`);
  }
  if (!isValidPinFormat(pin)) {
    throw new Error('Security PIN must be 4 to 6 digits.');
  }
  const passwordSaltBytes = new Uint8Array(16);
  const pinSaltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(passwordSaltBytes);
  window.crypto.getRandomValues(pinSaltBytes);

  const [passwordHash, pinHash] = await Promise.all([
    deriveSecretHashHex(password.trim(), passwordSaltBytes, PIN_PBKDF2_ITERATIONS),
    deriveSecretHashHex(pin.trim(), pinSaltBytes, PIN_PBKDF2_ITERATIONS),
  ]);

  return {
    passwordHash,
    passwordSalt: bytesToHex(passwordSaltBytes),
    pinHash,
    pinSalt: bytesToHex(pinSaltBytes),
    iterations: PIN_PBKDF2_ITERATIONS,
    algorithm: 'PBKDF2-SHA256',
  };
}

export async function verifySaltedSecretHash(
  candidate: string,
  storedHash: string,
  storedSalt: string,
  iterations: number
): Promise<boolean> {
  if (!candidate || storedHash.length !== 64 || storedSalt.length !== 32) {
    return false;
  }
  const boundedIterations = Math.min(
    Math.max(Number(iterations) || PIN_PBKDF2_ITERATIONS, 100000),
    500000
  );
  const saltBytes = hexToBytes(storedSalt);
  const candidateHash = await deriveSecretHashHex(candidate.trim(), saltBytes, boundedIterations);
  return constantTimeEqualHex(candidateHash, storedHash.toLowerCase());
}

export async function verifySaltedCredentialsHash(
  password: string,
  pin: string,
  stored: StoredAdminSecurityConfig
): Promise<boolean> {
  if (!isValidPasswordFormat(password) || !isValidPinFormat(pin)) {
    return false;
  }
  if (!stored.passwordHash || !stored.passwordSalt) {
    return false;
  }
  const [okPassword, okPin] = await Promise.all([
    verifySaltedSecretHash(password, stored.passwordHash, stored.passwordSalt, stored.iterations),
    verifySaltedSecretHash(pin, stored.pinHash, stored.pinSalt, stored.iterations),
  ]);
  return okPassword && okPin;
}

export function isValidStoredSecurityConfig(data: unknown): data is StoredAdminSecurityConfig {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  const hasValidPin =
    typeof obj.pinHash === 'string' &&
    /^[a-f0-9]{64}$/.test(obj.pinHash) &&
    typeof obj.pinSalt === 'string' &&
    /^[a-f0-9]{32}$/.test(obj.pinSalt) &&
    typeof obj.iterations === 'number' &&
    obj.iterations >= 100000 &&
    obj.iterations <= 500000 &&
    obj.algorithm === 'PBKDF2-SHA256';
  if (!hasValidPin) return false;

  const hasPassHash = 'passwordHash' in obj && obj.passwordHash !== undefined;
  const hasPassSalt = 'passwordSalt' in obj && obj.passwordSalt !== undefined;
  if (hasPassHash !== hasPassSalt) return false;
  if (hasPassHash) {
    return (
      typeof obj.passwordHash === 'string' &&
      /^[a-f0-9]{64}$/.test(obj.passwordHash) &&
      typeof obj.passwordSalt === 'string' &&
      /^[a-f0-9]{32}$/.test(obj.passwordSalt)
    );
  }
  return true;
}
