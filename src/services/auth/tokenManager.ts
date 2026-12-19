type TokenListener = (token: string | null) => void;

let accessToken: string | null = null;
const listeners = new Set<TokenListener>();

/**
 * Keeps the access token in memory only. The refresh token is an httpOnly cookie managed by the
 * backend, so nothing sensitive is ever written to web storage.
 */
export const tokenManager = {
  get: (): string | null => accessToken,

  set(token: string | null): void {
    accessToken = token;
    listeners.forEach((listener) => listener(token));
  },

  clear(): void {
    tokenManager.set(null);
  },

  subscribe(listener: TokenListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
