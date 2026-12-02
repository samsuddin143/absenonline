import {
  DEFAULT_GAS_URL,
  GAS_STORAGE_KEY,
  LOCAL_DB_STORAGE_KEY,
} from '../config/database';
import { DEFAULT_KOP_SETTINGS, createSeedDatabase } from '../data/seed';
import {
  Announcement,
  AppDatabase,
  AttendanceRecord,
  Employee,
  KopSettings,
} from '../types';

export type SyncSource = 'google_sheet' | 'server_realtime' | 'local_browser';

export interface SyncResult {
  db: AppDatabase;
  source: SyncSource;
  syncedAt: string;
  error?: string;
}

export function getSavedGasUrl(): string {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('db');
    if (fromQuery && fromQuery.startsWith('https://script.google.com/')) {
      localStorage.setItem(GAS_STORAGE_KEY, fromQuery.trim());
      return fromQuery.trim();
    }
    const stored = localStorage.getItem(GAS_STORAGE_KEY);
    if (stored && stored.trim()) return stored.trim();
  }
  return DEFAULT_GAS_URL.trim();
}

export function saveGasUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim();
  if (!trimmed) {
    localStorage.removeItem(GAS_STORAGE_KEY);
  } else {
    localStorage.setItem(GAS_STORAGE_KEY, trimmed);
  }
}

export function buildShareableDbUrl(gasUrl: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  if (gasUrl.trim()) {
    url.searchParams.set('db', gasUrl.trim());
  }
  return url.toString();
}

export function getLocalDb(): AppDatabase {
  if (typeof window === 'undefined') return createSeedDatabase();
  try {
    const raw = localStorage.getItem(LOCAL_DB_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      localStorage.setItem(LOCAL_DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    return normalizeDatabase(parsed);
  } catch {
    const seed = createSeedDatabase();
    localStorage.setItem(LOCAL_DB_STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function setLocalDb(db: AppDatabase): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LOCAL_DB_STORAGE_KEY, JSON.stringify(db));
}

export function normalizeDatabase(raw: Partial<AppDatabase>): AppDatabase {
  const seed = createSeedDatabase();
  const employees = Array.isArray(raw.employees) && raw.employees.length > 0 ? raw.employees : seed.employees;
  const attendance = Array.isArray(raw.attendance) ? raw.attendance : [];
  const announcements = Array.isArray(raw.announcements) ? raw.announcements : [];
  const settings: KopSettings = {
    ...DEFAULT_KOP_SETTINGS,
    ...(raw.settings || {}),
  };
  return {
    employees,
    attendance,
    announcements,
    settings,
    lastUpdated: raw.lastUpdated || new Date().toISOString(),
  };
}

async function fetchGasGet(gasUrl: string): Promise<AppDatabase> {
  const sep = gasUrl.includes('?') ? '&' : '?';
  const res = await fetch(`${gasUrl}${sep}action=syncAll&_t=${Date.now()}`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} dari Google Sheets`);
  }
  const data = await res.json();
  if (data && data.ok === false) {
    throw new Error(data.error || 'Gagal membaca Google Sheets');
  }
  return normalizeDatabase(data);
}

async function fetchGasPost(gasUrl: string, payload: Record<string, unknown>): Promise<AppDatabase> {
  // text/plain avoids CORS preflight OPTIONS on Google Apps Script Web Apps
  const res = await fetch(gasUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat menyimpan ke Google Sheets`);
  }
  const data = await res.json();
  if (data && data.ok === false) {
    throw new Error(data.error || 'Gagal menyimpan ke Google Sheets');
  }
  return normalizeDatabase(data);
}

async function tryServerGet(): Promise<AppDatabase | null> {
  try {
    const res = await fetch(`/api/db?_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const data = await res.json();
    return normalizeDatabase(data);
  } catch {
    return null;
  }
}

async function tryServerPost(endpoint: string, body: unknown): Promise<AppDatabase | null> {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const data = await res.json();
    return normalizeDatabase(data);
  } catch {
    return null;
  }
}

export async function syncDatabase(): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    try {
      const db = await fetchGasGet(gasUrl);
      setLocalDb(db);
      return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
    } catch (err) {
      const fallback = getLocalDb();
      return {
        db: fallback,
        source: 'local_browser',
        syncedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : 'Koneksi Google Sheets gagal',
      };
    }
  }

  const serverDb = await tryServerGet();
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  return {
    db: getLocalDb(),
    source: 'local_browser',
    syncedAt: new Date().toISOString(),
  };
}

export async function testGasConnection(gasUrl: string): Promise<{ ok: boolean; message: string; db?: AppDatabase }> {
  const trimmed = gasUrl.trim();
  if (!trimmed.startsWith('https://script.google.com/')) {
    return { ok: false, message: 'URL harus diawali https://script.google.com/' };
  }
  try {
    const db = await fetchGasGet(trimmed);
    return {
      ok: true,
      message: `Terhubung! Ditemukan ${db.employees.length} pegawai, ${db.attendance.length} data absensi, ${db.announcements.length} pengumuman.`,
      db,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal menghubungi Google Apps Script',
    };
  }
}

export async function pushDbToGas(gasUrl: string, db: AppDatabase): Promise<AppDatabase> {
  const updated = await fetchGasPost(gasUrl.trim(), { action: 'pushAll', db });
  setLocalDb(updated);
  return updated;
}

export async function upsertEmployeeAction(emp: Employee): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'upsertEmployee', employee: emp });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/employees/upsert', emp);
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const idx = local.employees.findIndex((e) => e.id === emp.id);
  const employees = [...local.employees];
  if (idx >= 0) employees[idx] = emp;
  else employees.push(emp);
  const next = { ...local, employees, lastUpdated: new Date().toISOString() };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}

export async function bulkEmployeesAction(list: Employee[]): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'bulkEmployees', employees: list });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/employees/bulk', { employees: list });
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const map = new Map(local.employees.map((e) => [e.id, e]));
  list.forEach((e) => map.set(e.id, e));
  const next = { ...local, employees: Array.from(map.values()), lastUpdated: new Date().toISOString() };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}

export async function deleteEmployeeAction(id: string): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'deleteEmployee', id });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/employees/delete', { id });
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const next = {
    ...local,
    employees: local.employees.filter((e) => e.id !== id),
    lastUpdated: new Date().toISOString(),
  };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}

export async function saveAttendanceAction(record: AttendanceRecord): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'saveAttendance', record });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/attendance/upsert', record);
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const idx = local.attendance.findIndex((a) => a.id === record.id);
  const attendance = [...local.attendance];
  if (idx >= 0) attendance[idx] = record;
  else attendance.unshift(record);
  const next = { ...local, attendance, lastUpdated: new Date().toISOString() };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}

export async function deleteAttendanceAction(id: string): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'deleteAttendance', id });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/attendance/delete', { id });
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const next = {
    ...local,
    attendance: local.attendance.filter((a) => a.id !== id),
    lastUpdated: new Date().toISOString(),
  };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}

export async function saveAnnouncementAction(announcement: Announcement): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'saveAnnouncement', announcement });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/announcements/upsert', announcement);
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const idx = local.announcements.findIndex((a) => a.id === announcement.id);
  const announcements = [...local.announcements];
  if (idx >= 0) announcements[idx] = announcement;
  else announcements.unshift(announcement);
  const next = { ...local, announcements, lastUpdated: new Date().toISOString() };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}

export async function deleteAnnouncementAction(id: string): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'deleteAnnouncement', id });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/announcements/delete', { id });
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const next = {
    ...local,
    announcements: local.announcements.filter((a) => a.id !== id),
    lastUpdated: new Date().toISOString(),
  };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}

export async function saveSettingsAction(settings: KopSettings): Promise<SyncResult> {
  const gasUrl = getSavedGasUrl();
  if (gasUrl) {
    const db = await fetchGasPost(gasUrl, { action: 'saveSettings', settings });
    setLocalDb(db);
    return { db, source: 'google_sheet', syncedAt: new Date().toISOString() };
  }

  const serverDb = await tryServerPost('/api/db/settings', settings);
  if (serverDb) {
    setLocalDb(serverDb);
    return { db: serverDb, source: 'server_realtime', syncedAt: new Date().toISOString() };
  }

  const local = getLocalDb();
  const next = { ...local, settings, lastUpdated: new Date().toISOString() };
  setLocalDb(next);
  return { db: next, source: 'local_browser', syncedAt: next.lastUpdated };
}
