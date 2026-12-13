/**
 * Cliente HTTP (Axios) para consumir la API REST.
 * - Adjunta automáticamente el token JWT en cada petición.
 * - Si el servidor responde 401, avisa a la app para cerrar la sesión.
 */
import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
      window.dispatchEvent(new Event('sesion-expirada'));
    }
    return Promise.reject(err);
  },
);

/** Mensaje legible a partir de un error de Axios. */
export const mensajeError = (err) =>
  err.response?.data?.msg || (err.request ? 'No se pudo conectar con el servidor' : 'Ocurrió un error inesperado');

export default api;
