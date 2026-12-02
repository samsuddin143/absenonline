import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, CheckCircle2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { getNationalHolidaysForYear } from '../data/holidays';
import { DEFAULT_LOGO_BANGKEP, DEFAULT_LOGO_SMP } from '../data/seed';
import { KopSettings } from '../types';
import { formatDateIndo, getTodayIso, resolveSignatureDate } from '../utils/formatters';
import { SchoolLogo } from './SchoolLogo';

interface KopSettingsViewProps {
  settings: KopSettings;
  onSave: (settings: KopSettings) => Promise<void>;
  saving: boolean;
}

export const KopSettingsView: React.FC<KopSettingsViewProps> = ({
  settings,
  onSave,
  saving,
}) => {
  const [form, setForm] = useState<KopSettings>(settings);
  const [notice, setNotice] = useState('');
  const [holidayYear, setHolidayYear] = useState<number>(new Date().getFullYear());
  const [customDate, setCustomDate] = useState('');
  const [customName, setCustomName] = useState('');

  const isDirtyRef = useRef<boolean>(false);
  const lastSettingsJsonRef = useRef<string>(JSON.stringify(settings));

  useEffect(() => {
    const nextJson = JSON.stringify(settings);
    if (!isDirtyRef.current && nextJson !== lastSettingsJsonRef.current) {
      lastSettingsJsonRef.current = nextJson;
      setForm(settings);
    }
  }, [settings]);

  const updateField = <K extends keyof KopSettings>(key: K, value: KopSettings[K]) => {
    isDirtyRef.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    await onSave(form);
    isDirtyRef.current = false;
    lastSettingsJsonRef.current = JSON.stringify(form);
    setNotice('Pengaturan Kop Surat, Tanda Tangan, dan Hari Libur berhasil disimpan permanen.');
  };

  const handleAddCustomHoliday = async () => {
    if (!customDate || !customName.trim()) return;
    const existing = form.customHolidays || [];
    const filtered = existing.filter((h) => h.date !== customDate);
    const nextHolidays = [...filtered, { date: customDate, name: customName.trim() }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const nextForm = { ...form, customHolidays: nextHolidays };
    setForm(nextForm);
    setCustomDate('');
    setCustomName('');
    await onSave(nextForm);
    isDirtyRef.current = false;
    lastSettingsJsonRef.current = JSON.stringify(nextForm);
    setNotice(`Hari libur "${customName.trim()}" berhasil disimpan.`);
  };

  const handleRemoveCustomHoliday = async (date: string) => {
    const nextHolidays = (form.customHolidays || []).filter((h) => h.date !== date);
    const nextForm = { ...form, customHolidays: nextHolidays };
    setForm(nextForm);
    await onSave(nextForm);
    isDirtyRef.current = false;
    lastSettingsJsonRef.current = JSON.stringify(nextForm);
  };

  const builtInHolidays = getNationalHolidaysForYear(holidayYear);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-sky-200 rounded-2xl p-6 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Pengaturan Kop Surat & Tanda Tangan Kepala Sekolah
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cukup diisi sekali oleh Admin agar otomatis digunakan selamanya pada setiap cetak dan
            unduh laporan PDF.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Baris 1 (Pemerintah Daerah)
              </label>
              <input
                type="text"
                required
                value={form.pemerintah}
                onChange={(e) => updateField('pemerintah', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Baris 2 (Dinas Pendidikan)
              </label>
              <input
                type="text"
                required
                value={form.dinas}
                onChange={(e) => updateField('dinas', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Baris 3 (Nama Sekolah)
              </label>
              <input
                type="text"
                required
                value={form.namaSekolah}
                onChange={(e) => updateField('namaSekolah', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kontak / Email / Website Sekolah
              </label>
              <input
                type="text"
                value={form.kontak}
                onChange={(e) => updateField('kontak', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Lengkap Sekolah
              </label>
              <input
                type="text"
                required
                value={form.alamat}
                onChange={(e) => updateField('alamat', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">
                  URL Logo Kiri (Logo Bangkep)
                </label>
                <button
                  type="button"
                  onClick={() => updateField('logoKiriUrl', DEFAULT_LOGO_BANGKEP)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900"
                >
                  <RotateCcw className="w-3 h-3" />
                  Default Bangkep
                </button>
              </div>
              <input
                type="url"
                value={form.logoKiriUrl}
                onChange={(e) => updateField('logoKiriUrl', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">
                  URL Logo Kanan (Logo Sekolah / SMP)
                </label>
                <button
                  type="button"
                  onClick={() => updateField('logoKananUrl', DEFAULT_LOGO_SMP)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:text-sky-900"
                >
                  <RotateCcw className="w-3 h-3" />
                  Default Sekolah
                </button>
              </div>
              <input
                type="url"
                value={form.logoKananUrl}
                onChange={(e) => updateField('logoKananUrl', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:border-sky-500 outline-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tempat / Kota Tanda Tangan
              </label>
              <input
                type="text"
                required
                value={form.kotaTtd}
                onChange={(e) => updateField('kotaTtd', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan Penandatangan
              </label>
              <input
                type="text"
                required
                value={form.jabatanTtd}
                onChange={(e) => updateField('jabatanTtd', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={form.namaKepsek}
                onChange={(e) => updateField('namaKepsek', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={form.nipKepsek}
                onChange={(e) => updateField('nipKepsek', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:border-sky-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-100 pt-5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jam Masuk Standar Sekolah
              </label>
              <input
                type="text"
                value={form.jamMasukStandar}
                onChange={(e) => updateField('jamMasukStandar', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:border-sky-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jam Pulang Standar Sekolah
              </label>
              <input
                type="text"
                value={form.jamPulangStandar}
                onChange={(e) => updateField('jamPulangStandar', e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:border-sky-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pengaturan Tanggal Tanda Tangan
              </label>
              <select
                value={form.tanggalTtdMode === 'manual' ? 'manual' : 'otomatis'}
                onChange={(e) => {
                  const nextMode = e.target.value as 'otomatis' | 'manual';
                  isDirtyRef.current = true;
                  setForm((prev) => ({
                    ...prev,
                    tanggalTtdMode: nextMode,
                    tanggalTtdManual:
                      nextMode === 'manual' && !prev.tanggalTtdManual
                        ? getTodayIso()
                        : prev.tanggalTtdManual,
                  }));
                }}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none"
              >
                <option value="otomatis">Otomatis (Tanggal Hari Ini / Cetak)</option>
                <option value="manual">Manual (Pilih Tanggal Sendiri)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {form.tanggalTtdMode === 'manual'
                  ? 'Tanggal Tanda Tangan Manual'
                  : 'Pratinjau Tanggal Otomatis'}
              </label>
              {form.tanggalTtdMode === 'manual' ? (
                <input
                  type="date"
                  value={form.tanggalTtdManual || getTodayIso()}
                  onChange={(e) => updateField('tanggalTtdManual', e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white tabular-nums focus:border-sky-500 outline-none"
                />
              ) : (
                <div className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 tabular-nums">
                  {formatDateIndo(getTodayIso())}
                </div>
              )}
            </div>
          </div>

          {notice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Kop Surat & Tanda Tangan'}
            </button>
          </div>
        </form>
      </div>

      {/* Live Preview */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <p className="text-xs font-semibold text-sky-700">
          Pratinjau Kop Surat & Blok Tanda Tangan PDF
        </p>

        <div className="border border-slate-200 rounded-xl p-6 bg-white">
          <div className="flex items-center justify-between gap-4 pb-3 border-b-[3px] border-slate-900">
            <SchoolLogo src={form.logoKiriUrl} alt="Logo Bangkep" className="w-16 h-16" />
            <div className="text-center flex-1">
              <p className="text-xs font-bold uppercase text-slate-900">{form.pemerintah}</p>
              <p className="text-xs font-bold uppercase text-slate-900">{form.dinas}</p>
              <h3 className="text-lg font-extrabold uppercase text-slate-900">{form.namaSekolah}</h3>
              <p className="text-xs text-slate-700">{form.alamat}</p>
              {form.kontak && <p className="text-[11px] text-slate-600">{form.kontak}</p>}
            </div>
            <SchoolLogo src={form.logoKananUrl} alt="Logo Sekolah" className="w-16 h-16" />
          </div>
          <div className="border-b border-slate-900 mt-[2px]" />

          <div className="mt-8 flex justify-end">
            <div className="w-64 text-xs text-slate-900">
              <p>
                {form.kotaTtd},{' '}
                {formatDateIndo(
                  resolveSignatureDate(form.tanggalTtdMode, form.tanggalTtdManual)
                )}
              </p>
              <p>{form.jabatanTtd},</p>
              <div className="h-14" />
              <p className="font-bold underline underline-offset-4">{form.namaKepsek}</p>
              <p className="font-mono tabular-nums mt-0.5">NIP. {form.nipKepsek}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Kalender Hari Libur Nasional & Cuti Bersama / Libur Sekolah */}
      <div className="bg-white border border-sky-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-2.5">
            <CalendarDays className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Pengaturan Hari Libur Nasional, Akhir Pekan & Libur Sekolah
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sabtu & Minggu otomatis terhitung libur. Hari Libur Nasional sudah tersedia otomatis
                dan Anda dapat menambahkan Cuti Bersama atau Libur Sekolah khusus di bawah ini.
              </p>
            </div>
          </div>
          <select
            value={holidayYear}
            onChange={(e) => setHolidayYear(Number(e.target.value))}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white tabular-nums shrink-0"
          >
            {Array.from(
              { length: 7 },
              (_, idx) => new Date().getFullYear() - 1 + idx
            ).map((y) => (
              <option key={y} value={y}>
                Tahun {y}
              </option>
            ))}
          </select>
        </div>

        {/* Add Custom Holiday */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-sky-50/70 border border-sky-100 rounded-xl p-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tanggal Libur Tambahan / Cuti Bersama
            </label>
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Keterangan Libur
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Contoh: Cuti Bersama Idulfitri / Libur Semester"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            />
          </div>
          <button
            type="button"
            disabled={saving || !customDate || !customName.trim()}
            onClick={handleAddCustomHoliday}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Tambah Hari Libur
          </button>
        </div>

        {(form.customHolidays || []).length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              Daftar Cuti Bersama & Libur Sekolah Tambahan:
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {(form.customHolidays || []).map((item) => (
                <div
                  key={item.date}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div>
                    <span className="font-mono font-semibold text-sky-800 tabular-nums mr-3">
                      {formatDateIndo(item.date)}
                    </span>
                    <span className="text-slate-800">{item.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomHoliday(item.date)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Hapus hari libur tambahan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            Daftar Hari Libur Nasional Tahun {holidayYear}:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {builtInHolidays.map((h) => (
              <div
                key={h.date}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-medium text-slate-800">{h.name}</span>
                <span className="font-mono tabular-nums text-slate-600 shrink-0">
                  {formatDateIndo(h.date)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
