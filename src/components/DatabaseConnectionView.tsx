import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  Link2,
  RefreshCw,
  Share2,
  UploadCloud,
} from 'lucide-react';
import {
  SyncSource,
  buildShareableDbUrl,
  getSavedGasUrl,
  pushDbToGas,
  saveGasUrl,
  testGasConnection,
} from '../services/db';
import { AppDatabase } from '../types';
import { GOOGLE_APPS_SCRIPT_CODE } from '../utils/gasScript';

interface DatabaseConnectionViewProps {
  db: AppDatabase;
  syncSource: SyncSource;
  lastSyncedAt: string;
  onDatabaseReplaced: (nextDb: AppDatabase, source: SyncSource) => void;
  onRefreshNow: () => Promise<void>;
}

export const DatabaseConnectionView: React.FC<DatabaseConnectionViewProps> = ({
  db,
  syncSource,
  lastSyncedAt,
  onDatabaseReplaced,
  onRefreshNow,
}) => {
  const [gasUrlInput, setGasUrlInput] = useState<string>(getSavedGasUrl());
  const [testing, setTesting] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const shareableUrl = gasUrlInput.trim() ? buildShareableDbUrl(gasUrlInput.trim()) : '';

  const handleTest = async () => {
    setTesting(true);
    setStatusMessage(null);
    const res = await testGasConnection(gasUrlInput);
    setStatusMessage({ ok: res.ok, text: res.message });
    setTesting(false);
  };

  const handleConnectAndSync = async () => {
    setTesting(true);
    setStatusMessage(null);
    const res = await testGasConnection(gasUrlInput);
    if (!res.ok || !res.db) {
      setStatusMessage({ ok: false, text: res.message });
      setTesting(false);
      return;
    }

    saveGasUrl(gasUrlInput.trim());

    // If sheet is completely empty, push initial seed employees & settings automatically
    if (res.db.employees.length === 0) {
      try {
        const pushed = await pushDbToGas(gasUrlInput.trim(), db);
        onDatabaseReplaced(pushed, 'google_sheet');
        setStatusMessage({
          ok: true,
          text: 'Terhubung! Data awal pegawai, absensi, dan kop surat berhasil dikirim ke Google Sheet baru Anda.',
        });
      } catch (err) {
        setStatusMessage({
          ok: false,
          text: err instanceof Error ? err.message : 'Gagal mengirim data awal ke Google Sheet.',
        });
      }
    } else {
      onDatabaseReplaced(res.db, 'google_sheet');
      setStatusMessage({
        ok: true,
        text: `Berhasil terhubung & tersinkronisasi dengan Google Sheet! (${res.db.employees.length} pegawai, ${res.db.attendance.length} absensi).`,
      });
    }
    setTesting(false);
  };

  const handlePushLocalToGas = async () => {
    if (!gasUrlInput.trim()) return;
    setPushing(true);
    setStatusMessage(null);
    try {
      saveGasUrl(gasUrlInput.trim());
      const updated = await pushDbToGas(gasUrlInput.trim(), db);
      onDatabaseReplaced(updated, 'google_sheet');
      setStatusMessage({
        ok: true,
        text: 'Seluruh data lokal (Pegawai, Absensi, Pengumuman, Kop Surat) berhasil disalin ke Google Sheet.',
      });
    } catch (err) {
      setStatusMessage({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal mengirim data ke Google Sheet.',
      });
    } finally {
      setPushing(false);
    }
  };

  const handleDisconnect = async () => {
    saveGasUrl('');
    setGasUrlInput('');
    setStatusMessage({
      ok: true,
      text: 'Koneksi Google Sheet diputus. Sistem kembali menggunakan penyimpanan server/browser lokal.',
    });
    await onRefreshNow();
  };

  const handleCopyScript = async () => {
    await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyShareLink = async () => {
    if (!shareableUrl) return;
    await navigator.clipboard.writeText(shareableUrl);
    setCopiedShareLink(true);
    setTimeout(() => setCopiedShareLink(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Connection Status & Form */}
      <section className="bg-white border border-sky-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Koneksi Database Google Sheet (Real-Time Multi-Perangkat)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Hubungkan aplikasi ke Google Spreadsheet Anda agar seluruh data pegawai, absensi,
                pengumuman, dan kop surat tersinkronisasi langsung di Netlify dan semua HP/laptop.
              </p>
            </div>
          </div>

          <div className="text-xs text-right shrink-0">
            <p className="font-semibold text-slate-800">
              Sumber Aktif:{' '}
              {syncSource === 'google_sheet'
                ? 'Google Sheets Cloud'
                : syncSource === 'server_realtime'
                  ? 'Server Real-Time Lokal'
                  : 'Penyimpanan Browser'}
            </p>
            <p className="text-slate-500 tabular-nums mt-0.5">
              Sinkron terakhir: {new Date(lastSyncedAt).toLocaleTimeString('id-ID')}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <label htmlFor="gas-url" className="block text-sm font-medium text-slate-700">
            URL Web App Google Apps Script
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="gas-url"
                type="url"
                value={gasUrlInput}
                onChange={(e) => setGasUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-xs sm:text-sm font-mono"
              />
            </div>
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || !gasUrlInput.trim()}
              className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-sm font-semibold text-slate-700 whitespace-nowrap"
            >
              {testing ? 'Menguji...' : 'Tes Koneksi'}
            </button>
            <button
              type="button"
              onClick={handleConnectAndSync}
              disabled={testing || !gasUrlInput.trim()}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold whitespace-nowrap"
            >
              Simpan & Hubungkan
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onRefreshNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tarik Data Terbaru Sekarang
            </button>
            <button
              type="button"
              onClick={handlePushLocalToGas}
              disabled={pushing || !gasUrlInput.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 text-slate-700 text-xs font-semibold"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              {pushing ? 'Mengunggah...' : 'Push Data Saat Ini ke Google Sheet'}
            </button>
            {syncSource === 'google_sheet' && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-rose-700 hover:bg-rose-50 border border-rose-200 text-xs font-semibold"
              >
                Putuskan Koneksi
              </button>
            )}
          </div>
        </div>

        {statusMessage && (
          <div
            className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
              statusMessage.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Shareable Link for Multi-Device Netlify Access */}
        {shareableUrl && (
          <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-900">
                <Share2 className="w-4 h-4" />
                <span>Tautan Akses Multi-Perangkat (Bagikan ke Guru & TAS)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
              >
                {copiedShareLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedShareLink ? 'Tersalin' : 'Salin Tautan'}
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Saat Guru atau Kepsek membuka tautan ini di HP/laptop mereka setelah aplikasi diunggah ke
              Netlify, perangkat mereka otomatis terhubung ke Google Sheet yang sama. Atau Anda juga
              dapat mengisi <code className="font-mono bg-white px-1 rounded">VITE_GAS_URL</code> di
              Environment Variables Netlify.
            </p>
            <p className="text-[11px] font-mono text-slate-700 bg-white border border-sky-100 rounded-lg p-2 break-all">
              {shareableUrl}
            </p>
          </div>
        )}
      </section>

      {/* Setup Guide & Copyable Code.gs */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Panduan Menghubungkan Google Sheet & Upload ke Netlify
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ikuti 4 langkah mudah di bawah ini untuk menjadikan Google Sheet sebagai database real-time.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyScript}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
          >
            {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedCode ? 'Kode Apps Script Tersalin!' : 'Salin Kode Code.gs'}
          </button>
        </div>

        <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700">
          <li>
            Buat <strong>Google Spreadsheet</strong> baru di Google Drive Anda.
          </li>
          <li>
            Buka menu <strong>Extensions &rarr; Apps Script</strong>, hapus kode bawaan, lalu tempel
            kode <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-xs">Code.gs</code> di bawah dan klik <strong>Save</strong>.
          </li>
          <li>
            Klik <strong>Deploy &rarr; New Deployment &rarr; Select type: Web App</strong>. Atur{' '}
            <em>Execute as</em>: <strong>Me</strong>, dan <em>Who has access</em>: <strong>Anyone (Siapa saja)</strong>, lalu klik Deploy dan salin <strong>Web App URL</strong>.
          </li>
          <li>
            Tempel Web App URL tersebut pada kolom di atas lalu klik <strong>Simpan & Hubungkan</strong>. Untuk hosting di Netlify, jalankan <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-xs">npm run build</code> lalu unggah folder <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-xs">dist</code> ke Netlify (dan opsional tambahkan env var <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-xs">VITE_GAS_URL</code> di Netlify).
          </li>
        </ol>

        <pre className="bg-slate-900 text-sky-100 rounded-xl p-4 text-xs font-mono overflow-x-auto max-h-72 leading-relaxed">
          {GOOGLE_APPS_SCRIPT_CODE}
        </pre>
      </section>
    </div>
  );
};
