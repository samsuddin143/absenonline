import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  Database,
  FileSpreadsheet,
  FileText,
  Home,
  LogOut,
  Megaphone,
  Menu,
  RefreshCw,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { AnnouncementsManager } from './components/AnnouncementsManager';
import { AttendanceForm } from './components/AttendanceForm';
import { DashboardHome } from './components/DashboardHome';
import { DatabaseConnectionView } from './components/DatabaseConnectionView';
import { EmployeesManager } from './components/EmployeesManager';
import { KopSettingsView } from './components/KopSettingsView';
import { KepsekAbsenceEntry } from './components/KepsekAbsenceEntry';
import { LandingAuth } from './components/LandingAuth';
import { ReportsView } from './components/ReportsView';
import { SchoolLogo } from './components/SchoolLogo';
import { AUTH_SESSION_STORAGE_KEY } from './config/database';
import {
  SyncSource,
  bulkEmployeesAction,
  deleteAnnouncementAction,
  deleteAttendanceAction,
  deleteEmployeeAction,
  getLocalDb,
  saveAnnouncementAction,
  saveAttendanceAction,
  saveSettingsAction,
  syncDatabase,
  upsertEmployeeAction,
} from './services/db';
import {
  Announcement,
  AppDatabase,
  AttendanceRecord,
  AuthSession,
  Employee,
  KopSettings,
} from './types';

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

function loadSavedSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => getLocalDb());
  const [syncSource, setSyncSource] = useState<SyncSource>('local_browser');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(new Date().toISOString());
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [session, setSession] = useState<AuthSession | null>(() => loadSavedSession());
  const [activeTab, setActiveTab] = useState<string>('dasbor');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const performSync = useCallback(async (silent = false) => {
    if (!silent) setSyncing(true);
    try {
      const res = await syncDatabase();
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
      setSyncError(res.error || null);
    } finally {
      if (!silent) setSyncing(false);
    }
  }, []);

  // Initial sync + real-time multi-device listeners
  useEffect(() => {
    performSync(false);

    // Real-time SSE listener only when Node backend server is active
    let es: EventSource | null = null;
    if (syncSource === 'server_realtime') {
      try {
        es = new EventSource('/api/stream');
        es.onmessage = () => {
          performSync(true);
        };
        es.onerror = () => {
          es?.close();
        };
      } catch {
        // Ignore on static Netlify hosting
      }
    }

    // Real-time polling (especially for Google Sheets multi-device sync)
    const intervalMs = syncSource === 'google_sheet' ? 6000 : 12000;
    const timer = window.setInterval(() => {
      performSync(true);
    }, intervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        performSync(true);
      }
    };
    window.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (es) es.close();
      window.clearInterval(timer);
      window.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [performSync, syncSource]);

  // Keep current logged-in employee synchronized with database updates
  const currentUser: Employee | null = useMemo(() => {
    if (!session) return null;
    const fresh = db.employees.find((e) => e.id === session.employee.id);
    return fresh || session.employee;
  }, [session, db.employees]);

  const handleLogin = (employee: Employee, loginType: 'admin' | 'pegawai') => {
    const newSession: AuthSession = {
      employee,
      loginType,
      loggedInAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(newSession));
    setSession(newSession);
    setActiveTab('dasbor');
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    setSession(null);
    setActiveTab('dasbor');
    setMobileMenuOpen(false);
  };

  // Database action handlers
  const handleSaveAttendance = async (record: AttendanceRecord) => {
    setSaving(true);
    try {
      const res = await saveAttendanceAction(record);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAttendance = async (id: string) => {
    setSaving(true);
    try {
      const res = await deleteAttendanceAction(id);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const handleUpsertEmployee = async (emp: Employee) => {
    setSaving(true);
    try {
      const res = await upsertEmployeeAction(emp);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkEmployees = async (list: Employee[]) => {
    setSaving(true);
    try {
      const res = await bulkEmployeesAction(list);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    setSaving(true);
    try {
      const res = await deleteEmployeeAction(id);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAnnouncement = async (ann: Announcement) => {
    setSaving(true);
    try {
      const res = await saveAnnouncementAction(ann);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setSaving(true);
    try {
      const res = await deleteAnnouncementAction(id);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (settings: KopSettings) => {
    setSaving(true);
    try {
      const res = await saveSettingsAction(settings);
      setDb(res.db);
      setSyncSource(res.source);
      setLastSyncedAt(res.syncedAt);
    } finally {
      setSaving(false);
    }
  };

  const syncLabel =
    syncSource === 'google_sheet'
      ? 'Google Sheets Real-Time'
      : syncSource === 'server_realtime'
        ? 'Sinkronisasi Real-Time'
        : 'Penyimpanan Lokal';

  if (!currentUser) {
    return (
      <LandingAuth
        employees={db.employees}
        settings={db.settings}
        onLogin={handleLogin}
        dbConnectedLabel={syncLabel}
      />
    );
  }

  const navItems: NavItem[] = (() => {
    if (currentUser.level === 'Admin') {
      return [
        { id: 'dasbor', label: 'Dasbor', icon: Home },
        { id: 'pegawai', label: 'Data Pegawai', icon: Users },
        { id: 'rekapan', label: 'Rekapan Bulanan', icon: FileSpreadsheet },
        { id: 'pengumuman', label: 'Pengumuman', icon: Megaphone },
        { id: 'kop', label: 'Kop Surat & TTD', icon: FileText },
        { id: 'database', label: 'Koneksi Google Sheet', icon: Database },
      ];
    }
    if (currentUser.level === 'Kepsek') {
      return [
        { id: 'dasbor', label: 'Dasbor', icon: Home },
        { id: 'absensi', label: 'Absensi Saya', icon: CalendarCheck2 },
        { id: 'absen-pegawai', label: 'Isi Absen Tidak Hadir', icon: UserMinus },
        { id: 'pengumuman', label: 'Pengumuman', icon: Megaphone },
        { id: 'rekapan', label: 'Rekapan & Cetak PDF', icon: FileSpreadsheet },
      ];
    }
    return [
      { id: 'dasbor', label: 'Dasbor', icon: Home },
      { id: 'absensi', label: 'Menu Absensi', icon: CalendarCheck2 },
      { id: 'rekapan', label: 'Rekapan Absensi', icon: FileSpreadsheet },
    ];
  })();

  const activeNav = navItems.find((item) => item.id === activeTab) || navItems[0];

  const handleSelectNav = (id: string) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f4f9ff] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-sky-100">
        <div className="p-5 border-b border-sky-100 flex items-center gap-3">
          <SchoolLogo src={db.settings.logoKananUrl} alt="Logo Sekolah" className="w-10 h-10" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-sky-700 truncate">SIPRESENSI</p>
            <h1 className="text-sm font-bold text-slate-900 truncate">
              {db.settings.namaSekolah}
            </h1>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-sky-50 hover:text-sky-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sky-100 space-y-3">
          <div className="px-2">
            <p className="text-xs font-bold text-slate-900 truncate">{currentUser.nama}</p>
            <p className="text-[11px] text-slate-500 truncate">
              {currentUser.level} · {currentUser.jabatan}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-sky-100 z-10">
            <div className="p-4 border-b border-sky-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <SchoolLogo src={db.settings.logoKananUrl} alt="Logo Sekolah" className="w-9 h-9" />
                <span className="text-sm font-bold text-slate-900 truncate">
                  {db.settings.namaSekolah}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-sky-100 space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-900 truncate">{currentUser.nama}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {currentUser.level} · {currentUser.jabatan}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-sky-100 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-sky-50"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                {currentUser.level} · {db.settings.namaSekolah}
              </p>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span>{syncLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <button
              type="button"
              onClick={() => performSync(false)}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-semibold text-sky-800 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Menyinkronkan' : 'Sinkronkan'}</span>
            </button>
          </div>
        </header>

        {syncError && (
          <div className="no-print mx-4 sm:mx-8 mt-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
            Gagal menyinkronkan dengan Google Sheet ({syncError}). Menampilkan data cache lokal.
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeNav.id === 'dasbor' && (
            <DashboardHome
              currentUser={currentUser}
              employees={db.employees}
              attendance={db.attendance}
              announcements={db.announcements}
              settings={db.settings}
              onNavigate={setActiveTab}
            />
          )}

          {activeNav.id === 'absensi' && currentUser.level !== 'Admin' && (
            <AttendanceForm
              currentUser={currentUser}
              attendance={db.attendance}
              customHolidays={db.settings.customHolidays}
              onSave={handleSaveAttendance}
              saving={saving}
            />
          )}

          {activeNav.id === 'absen-pegawai' && currentUser.level === 'Kepsek' && (
            <KepsekAbsenceEntry
              currentUser={currentUser}
              employees={db.employees}
              attendance={db.attendance}
              customHolidays={db.settings.customHolidays}
              onSave={handleSaveAttendance}
              saving={saving}
            />
          )}

          {activeNav.id === 'pengumuman' &&
            (currentUser.level === 'Admin' || currentUser.level === 'Kepsek') && (
              <AnnouncementsManager
                currentUser={currentUser}
                employees={db.employees}
                announcements={db.announcements}
                onSave={handleSaveAnnouncement}
                onDelete={handleDeleteAnnouncement}
                saving={saving}
              />
            )}

          {activeNav.id === 'pegawai' && currentUser.level === 'Admin' && (
            <EmployeesManager
              employees={db.employees}
              onUpsert={handleUpsertEmployee}
              onBulkUpsert={handleBulkEmployees}
              onDelete={handleDeleteEmployee}
              saving={saving}
            />
          )}

          {activeNav.id === 'rekapan' && (
            <ReportsView
              currentUser={currentUser}
              employees={db.employees}
              attendance={db.attendance}
              settings={db.settings}
              onDeleteAttendance={
                currentUser.level === 'Admin' ? handleDeleteAttendance : undefined
              }
            />
          )}

          {activeNav.id === 'kop' && currentUser.level === 'Admin' && (
            <KopSettingsView
              settings={db.settings}
              onSave={handleSaveSettings}
              saving={saving}
            />
          )}

          {activeNav.id === 'database' && currentUser.level === 'Admin' && (
            <DatabaseConnectionView
              db={db}
              syncSource={syncSource}
              lastSyncedAt={lastSyncedAt}
              onDatabaseReplaced={(nextDb, source) => {
                setDb(nextDb);
                setSyncSource(source);
                setLastSyncedAt(new Date().toISOString());
                setSyncError(null);
              }}
              onRefreshNow={() => performSync(false)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
