import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  // Use relative URL - Nginx proxies /api/ to the backend in production.
  // In local dev (pnpm dev), VITE_API_BASE_URL can be set to http://localhost:5000/api
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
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
