/**
 * Cache module-level pour les données des pages.
 * Persiste pendant toute la session (navigation SPA) mais est vidé au rechargement.
 * Permet un affichage instantané des pages déjà visitées.
 */
const store = new Map<string, unknown>();

export const pageCache = {
  get<T>(key: string): T | null {
    return (store.get(key) as T) ?? null;
  },
  set(key: string, data: unknown) {
    store.set(key, data);
  },
  invalidate(key: string) {
    store.delete(key);
  },
};
