import axios from 'axios';
import { env } from '@/config/env';

export const client = axios.create({
  baseURL: env.API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const countryId = localStorage.getItem('country_id');
  if (countryId) {
    // Propage le pays sélectionné au Core Service
    if (!config.headers) {
      config.headers = {};
    }
    (config.headers as unknown as Record<string, string>)['X-Country-Id'] = countryId;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      
      // Ne pas rediriger si on est déjà sur la page de connexion
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
