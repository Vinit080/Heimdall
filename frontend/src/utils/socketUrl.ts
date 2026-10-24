/**
 * Resolves the backend Socket.IO / WebSocket server URL.
 * 
 * In production on heimdall.bond or Vercel, defaults to 'https://api.heimdall.bond'.
 * In local development, falls back to VITE_SOCKET_URL, VITE_API_BASE_URL origin, or localhost:5000.
 */
export const getSocketUrl = (): string => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'heimdall.bond' || host.endsWith('.heimdall.bond') || host.endsWith('.vercel.app')) {
      return 'https://api.heimdall.bond';
    }
  }
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase && apiBase.startsWith('http')) {
    return apiBase.replace(/\/api\/?$/, '');
  }
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000';
};
