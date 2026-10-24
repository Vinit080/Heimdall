import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// In production on heimdall.bond or vercel, always use relative '/api' so Vercel edge proxies to Render.
// This prevents cross-origin CORS preflight failures and DNS lookup failures in the browser.
const getBaseURL = () => {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'heimdall.bond' || host.endsWith('.heimdall.bond') || host.endsWith('.vercel.app')) {
      return '/api';
    }
  }
  return import.meta.env.VITE_API_BASE_URL || '/api';
};

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const msg = error.response.data?.msg || '';
      
      if (status === 401 || (status === 422 && (msg.includes('Signature verification failed') || msg.includes('Token') || msg.includes('Not enough segments')))) {
        // Clear token and redirect to login if unauthorized or token is invalid
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
