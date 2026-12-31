/**
 * Lightweight 15-minute TTL localStorage cache for public storefront Firestore data.
 * Prevents repeated reads on reloads/navigation and keeps the site smooth & available
 * when Firestore hits daily read limits or the visitor is briefly offline.
 */

export const STORE_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const ORDERS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes for signed-in order lists

export const CACHE_KEYS = {
  settings: 'mk_cache_settings_v2',
  products: 'mk_cache_products_v2',
  categories: 'mk_cache_categories_v2',
  occasions: 'mk_cache_occasions_v2',
  giftBoxes: 'mk_cache_gift_boxes_v2',
  reviews: 'mk_cache_reviews_v2',
  blogs: 'mk_cache_blogs_v2',
  faqs: 'mk_cache_faqs_v2',
  coupons: 'mk_cache_coupons_v2',
  paidAdSlots: 'mk_cache_paid_ad_slots_v2',
  userOrdersPrefix: 'mk_cache_orders_v2_',
} as const;

interface CacheEnvelope<T> {
  ts: number;
  data: T;
}

export interface CacheReadResult<T> {
  data: T;
  expired: boolean;
  ageMs: number;
}

export function readTimedCache<T>(
  key: string,
  ttlMs: number = STORE_CACHE_TTL_MS
): CacheReadResult<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CacheEnvelope<T>>;
    if (!parsed || typeof parsed.ts !== 'number' || parsed.data === undefined) {
      return null;
    }
    const ageMs = Math.max(0, Date.now() - parsed.ts);
    return {
      data: parsed.data as T,
      expired: ageMs >= ttlMs,
      ageMs,
    };
  } catch {
    return null;
  }
}

export function writeTimedCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  const envelope: CacheEnvelope<T> = {
    ts: Date.now(),
    data,
  };
  try {
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Storage quota full — silently skip caching without breaking app flow
  }
}

export function clearTimedCache(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function readSessionTimedCache<T>(
  key: string,
  ttlMs: number = ORDERS_CACHE_TTL_MS
): CacheReadResult<T> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CacheEnvelope<T>>;
    if (!parsed || typeof parsed.ts !== 'number' || parsed.data === undefined) {
      return null;
    }
    const ageMs = Math.max(0, Date.now() - parsed.ts);
    return {
      data: parsed.data as T,
      expired: ageMs >= ttlMs,
      ageMs,
    };
  } catch {
    return null;
  }
}

export function writeSessionTimedCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // ignore
  }
}
