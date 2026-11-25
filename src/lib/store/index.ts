import { MemoryStore } from "./memory";
import type { Store } from "./types";

export { DuplicateResponseError, type Store } from "./types";
export { MemoryStore } from "./memory";

const g = globalThis as unknown as { __anonaynaStore?: Store };

/**
 * FIRESTORE_EMULATOR_HOST tanımlıysa Firestore emulator, değilse bellek-içi depo.
 * STORE=memory ile bellek-içi depo zorlanabilir.
 */
export async function getStore(): Promise<Store> {
  if (g.__anonaynaStore) return g.__anonaynaStore;
  if (process.env.STORE !== "memory" && process.env.FIRESTORE_EMULATOR_HOST) {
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
