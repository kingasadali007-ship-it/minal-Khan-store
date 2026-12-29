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

export interface StoredAdminPinConfig {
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

async function derivePinHashHex(
  pin: string,
  saltBytes: Uint8Array,
  iterations: number
): Promise<string> {
  if (!window.crypto?.subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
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

export async function createSaltedPinHash(pin: string): Promise<StoredAdminPinConfig> {
  if (!isValidPinFormat(pin)) {
    throw new Error('Security PIN must be 4 to 6 digits.');
  }
  const saltBytes = new Uint8Array(16);
  window.crypto.getRandomValues(saltBytes);
  const pinHash = await derivePinHashHex(pin, saltBytes, PIN_PBKDF2_ITERATIONS);
  return {
    pinHash,
    pinSalt: bytesToHex(saltBytes),
    iterations: PIN_PBKDF2_ITERATIONS,
    algorithm: 'PBKDF2-SHA256',
  };
}

export async function verifySaltedPinHash(
  pin: string,
  stored: StoredAdminPinConfig
): Promise<boolean> {
  if (!isValidPinFormat(pin)) return false;
  if (
    !stored.pinHash ||
    !stored.pinSalt ||
    stored.pinHash.length !== 64 ||
    stored.pinSalt.length !== 32
  ) {
    return false;
  }
  const iterations = Math.min(Math.max(Number(stored.iterations) || PIN_PBKDF2_ITERATIONS, 100000), 500000);
  const saltBytes = hexToBytes(stored.pinSalt);
  const candidateHash = await derivePinHashHex(pin, saltBytes, iterations);
  return constantTimeEqualHex(candidateHash, stored.pinHash.toLowerCase());
}

export function isValidStoredPinConfig(data: unknown): data is StoredAdminPinConfig {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.pinHash === 'string' &&
    /^[a-f0-9]{64}$/.test(obj.pinHash) &&
    typeof obj.pinSalt === 'string' &&
    /^[a-f0-9]{32}$/.test(obj.pinSalt) &&
    typeof obj.iterations === 'number' &&
    obj.iterations >= 100000 &&
    obj.iterations <= 500000 &&
    obj.algorithm === 'PBKDF2-SHA256'
  );
}
