/**
 * Konfigurasi Database Google Sheets (Google Apps Script Web App URL)
 *
 * Untuk deployment Netlify agar seluruh perangkat langsung terhubung tanpa perlu pengaturan ulang:
 * 1. Set Environment Variable di Netlify: VITE_GAS_URL = https://script.google.com/macros/s/.../exec
 *    ATAU
 * 2. Tempel URL Web App Google Apps Script Anda ke DEFAULT_GAS_URL di bawah sebelum menjalankan `npm run build`.
 */
export const DEFAULT_GAS_URL = (import.meta.env.VITE_GAS_URL as string | undefined) || '';

export const GAS_STORAGE_KEY = 'sipresensi_gas_url_v1';
export const LOCAL_DB_STORAGE_KEY = 'sipresensi_local_db_v1';
export const AUTH_SESSION_STORAGE_KEY = 'sipresensi_auth_session_v1';
