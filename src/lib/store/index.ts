import { MemoryStore } from "./memory";
import type { Store } from "./types";

export { DuplicateResponseError, type Store } from "./types";
export { MemoryStore } from "./memory";

const g = globalThis as unknown as { __anonaynaStore?: Store };

function hasFirestoreConfig() {
  return Boolean(
    process.env.FIRESTORE_EMULATOR_HOST ||
      process.env.FIREBASE_SERVICE_ACCOUNT ||
      (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL),
  );
}

/**
 * STORE=memory veya yapılandırma yoksa bellek-içi depo.
 * FIRESTORE_EMULATOR_HOST veya üretim servis hesabı env'leri varsa Firestore.
 * Firebase Functions kullanılmaz; bağlantı Vercel route handler'larından açılır.
 */
export async function getStore(): Promise<Store> {
  if (g.__anonaynaStore) return g.__anonaynaStore;
  if (process.env.STORE !== "memory" && hasFirestoreConfig()) {
    const { FirestoreStore } = await import("./firestore");
    g.__anonaynaStore = new FirestoreStore();
  } else {
    g.__anonaynaStore = new MemoryStore();
  }
  return g.__anonaynaStore;
}

export function setStoreForTests(store: Store) {
  g.__anonaynaStore = store;
}
