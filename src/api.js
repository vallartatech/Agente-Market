// Cliente único del API de Agente Market.
//
//   import api from '../api';
//   const { data } = await api.get('/servicios');          // la URL base y el token se ponen solos
//   await api.post('/cotizaciones', formData);              // el progreso de subida también aplica
//
// - URL base: VITE_API_BASE_URL (los .env). Una URL absoluta (https://...) se respeta tal cual.
// - Token: se toma de localStorage en cada petición, así nunca queda uno viejo tras un login/logout.
//   Solo se envía a nuestro API: una llamada a Cloudinary, Google, etc. no lo recibe.
// - Los interceptores de sesión (401/403 en AuthContext) y de progreso/compresión de subidas
//   (progresoSubida.js) se registran también sobre esta instancia.
import axios from 'axios';

export const API_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

// Clave donde Login guarda el token de Sanctum
export const TOKEN_KEY = 'agente_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

// Para fetch() u otros clientes que no pasan por `api`
export const authHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const esUrlAbsoluta = (url = '') => /^[a-z][a-z\d+\-.]*:\/\//i.test(url);
// Va a nuestro API: ruta relativa (usa baseURL) o absoluta que empieza con API_URL
const vaAlApi = (url = '') => !esUrlAbsoluta(url) || (API_URL !== '' && url.startsWith(API_URL));

const api = axios.create({
  baseURL: API_URL,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && vaAlApi(config.url) && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

export default api;
