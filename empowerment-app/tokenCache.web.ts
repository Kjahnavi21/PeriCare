/**
 * Token cache for Clerk on web.
 * expo-secure-store is not available on web, so we use localStorage.
 */
export const tokenCache = {
  async getToken(key: string) {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      return null;
    } catch {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {}
  },
};
