// Keep requests on the frontend origin by default. In local development Vite
// proxies these paths to the API, so the browser also works when the app is
// opened from another device on the developer's LAN.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;
// Socket.IO needs a long-running server. When the API runs as Vercel
// serverless functions (no VITE_SOCKET_URL in a production build), live
// updates are switched off instead of retrying a connection that can never
// succeed. Set VITE_REALTIME_ENABLED=true/false to override.
export const REALTIME_ENABLED = import.meta.env.VITE_REALTIME_ENABLED
  ? import.meta.env.VITE_REALTIME_ENABLED === 'true'
  : !import.meta.env.PROD || Boolean(import.meta.env.VITE_SOCKET_URL);
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'VetLink-Hub';

export const MAP_TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const MAP_ATTRIBUTION =
  import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; OpenStreetMap contributors';
export const MAP_DEFAULT_LATITUDE = Number(import.meta.env.VITE_DEFAULT_LATITUDE) || 7.8731;
export const MAP_DEFAULT_LONGITUDE = Number(import.meta.env.VITE_DEFAULT_LONGITUDE) || 80.7718;
export const MAP_DEFAULT_ZOOM = Number(import.meta.env.VITE_DEFAULT_ZOOM) || 8;

export const EMERGENCY_AVERAGE_SPEED_KMH =
  Number(import.meta.env.VITE_EMERGENCY_AVERAGE_SPEED_KMH) || 30;
