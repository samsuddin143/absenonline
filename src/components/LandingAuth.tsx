import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { Employee, KopSettings, RoleLevel } from '../types';
import { SchoolLogo } from './SchoolLogo';

interface LandingAuthProps {
  employees: Employee[];
  settings: KopSettings;
  onLogin: (employee: Employee, loginType: 'admin' | 'pegawai') => void;
  dbConnectedLabel: string;
}

export const LandingAuth: React.FC<LandingAuthProps> = ({
  employees,
  settings,
  onLogin,
  dbConnectedLabel,
}) => {
  const [selectedPortal, setSelectedPortal] = useState<'none' | 'admin' | 'pegawai'>('none');
  const [pegawaiLevel, setPegawaiLevel] = useState<Exclude<RoleLevel, 'Admin'>>('Guru');
  const [username, setUsername] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handlePortalSelect = (portal: 'admin' | 'pegawai') => {
    setSelectedPortal(portal);
    setUsername('');
    setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const input = username.trim().replace(/\s+/g, '').toLowerCase();

    if (!input) {
      setErrorMsg('Silakan masukkan username terlebih dahulu.');
      return;
    }

    if (selectedPortal === 'admin') {
      const matched = employees.find(
        (emp) =>
          emp.level === 'Admin' &&
          (emp.username.replace(/\s+/g, '').toLowerCase() === input ||
            emp.nip.replace(/\s+/g, '').toLowerCase() === input)
      );
      if (!matched) {
        setErrorMsg('Username Admin tidak ditemukan dalam database.');
        return;
      }
      onLogin(matched, 'admin');
      return;
    }

    if (selectedPortal === 'pegawai') {
      const matched = employees.find(
        (emp) =>
          emp.level === pegawaiLevel &&
          (emp.username.replace(/\s+/g, '').toLowerCase() === input ||
            emp.nip.replace(/\s+/g, '').toLowerCase() === input)
      );
      if (!matched) {
        setErrorMsg(
          `Username / NIP untuk level ${pegawaiLevel} tidak ditemukan. Periksa kembali level dan username Anda.`
        );
        return;
      }
      onLogin(matched, 'pegawai');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-sky-50/70 flex flex-col">
      {/* Top Institution Bar */}
      <header className="w-full border-b border-sky-100 bg-white/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <SchoolLogo src={settings.logoKiriUrl} alt="Logo Daerah" className="w-10 h-10 sm:w-11 sm:h-11" />
            <SchoolLogo src={settings.logoKananUrl} alt="Logo Sekolah" className="w-10 h-10 sm:w-11 sm:h-11" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-sky-700 truncate">{settings.dinas}</p>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {settings.namaSekolah}
              </h1>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 shrink-0">
            <span>SIPRESENSI</span>
            <span aria-hidden="true">·</span>
            <span>{dbConnectedLabel}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="w-full max-w-4xl">
          {selectedPortal === 'none' ? (
            <div className="space-y-8">
              <div className="text-center max-w-2xl mx-auto space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-sky-700 tracking-wide">
                  Portal Kehadiran Digital Sekolah
                </p>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight text-balance">
                  Sistem Absensi Guru dan Tenaga Administrasi Sekolah
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Pilih portal masuk di bawah ini. Sesi login tersimpan otomatis di perangkat Anda
                  selama Anda tidak menekan tombol Keluar.
                </p>
              </div>

              {/* Two Card Buttons: Admin & Pegawai */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                <button
                  type="button"
                  onClick={() => handlePortalSelect('admin')}
                  className="group text-left bg-white border border-sky-200 hover:border-sky-500 rounded-2xl p-7 shadow-sm hover:shadow-md transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="w-14 h-14 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center group-hover:bg-sky-600 group-hover:text-white transition-colors">
                      <ShieldCheck className="w-7 h-7" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 group-hover:translate-x-0.5 transition-transform">
                      Masuk Admin <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="mt-6 space-y-2">
                    <h3 className="text-xl font-bold text-slate-900">Admin</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Kelola data pegawai (input satuan & masal), pengaturan kop surat, koneksi
                      database Google Sheet, serta cetak & unduh rekapan PDF keseluruhan.
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                    <span>Akses cepat</span>
                    <span aria-hidden="true">·</span>
                    <span>Cukup masukkan Username</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handlePortalSelect('pegawai')}
                  className="group text-left bg-white border border-sky-200 hover:border-sky-500 rounded-2xl p-7 shadow-sm hover:shadow-md transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="w-14 h-14 rounded-xl bg-sky-600 text-white flex items-center justify-center group-hover:bg-sky-700 transition-colors">
                      <Users className="w-7 h-7" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 group-hover:translate-x-0.5 transition-transform">
                      Masuk Pegawai <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="mt-6 space-y-2">
                    <h3 className="text-xl font-bold text-slate-900">Pegawai</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Portal untuk Kepala Sekolah, Guru, dan Tenaga Administrasi Sekolah (TAS) untuk
                      absensi datang/pulang, pengumuman, dan melihat rekapan.
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                    <span>Level: Kepsek, Guru, TAS</span>
                    <span aria-hidden="true">·</span>
                    <span>Login sekali di perangkat</span>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto bg-white border border-sky-200 rounded-2xl p-6 sm:p-8 shadow-sm">
              <button
                type="button"
                onClick={() => setSelectedPortal('none')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:text-sky-900 mb-6 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Pilihan Portal
              </button>

              <div className="flex items-center gap-3.5 mb-6">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedPortal === 'admin'
                      ? 'bg-sky-100 text-sky-700'
                      : 'bg-sky-600 text-white'
                  }`}
                >
                  {selectedPortal === 'admin' ? (
                    <ShieldCheck className="w-6 h-6" />
                  ) : (
                    <UserCheck className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {selectedPortal === 'admin' ? 'Login Administrator' : 'Login Pegawai'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {selectedPortal === 'admin'
                      ? 'Masukkan username Admin untuk mengelola sistem'
                      : 'Pilih level jabatan dan masukkan username / NIP'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {selectedPortal === 'pegawai' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Level Pegawai
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Kepsek', 'Guru', 'TAS'] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            setPegawaiLevel(lvl);
                            setErrorMsg('');
                          }}
                          className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap ${
                            pegawaiLevel === lvl
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-sky-50/50 text-slate-700 border-slate-200 hover:border-sky-300'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="login-username" className="block text-sm font-medium text-slate-700 mb-1.5">
                    {selectedPortal === 'admin' ? 'Username Admin' : 'Username / NIP / NIPPPK'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={
                        selectedPortal === 'admin'
                          ? 'Masukkan username (contoh: admin)'
                          : 'Masukkan username atau NIP/NIPPPK'
                      }
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm text-slate-900 tabular-nums"
                      autoFocus
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition-colors shadow-sm"
                >
                  Masuk ke Aplikasi
                </button>
              </form>

              {/* Helpful quick guide for first-time testing */}
              <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                <p className="font-medium text-slate-700">Informasi Login Tersedia:</p>
                {selectedPortal === 'admin' ? (
                  <p>
                    Username Admin bawaan: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">admin</code>
                  </p>
                ) : (
                  <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                    {employees
                      .filter((e) => e.level === pegawaiLevel)
                      .slice(0, 4)
                      .map((e) => (
                        <div key={e.id} className="flex items-center justify-between gap-2">
                          <span className="truncate text-slate-600">{e.nama}</span>
                          <button
                            type="button"
                            onClick={() => setUsername(e.username)}
                            className="font-mono text-[11px] bg-sky-50 hover:bg-sky-100 text-sky-700 px-2 py-0.5 rounded shrink-0"
                          >
                            {e.username}
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="py-4 px-6 border-t border-sky-100 bg-white/70 text-center text-xs text-slate-500">
        {settings.namaSekolah} · {settings.pemerintah}
      </footer>
    </div>
  );
};
