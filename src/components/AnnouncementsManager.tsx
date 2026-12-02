import React, { useState } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { Announcement, Employee } from '../types';
import { formatDateTimeIndo } from '../utils/formatters';

interface AnnouncementsManagerProps {
  currentUser: Employee;
  employees: Employee[];
  announcements: Announcement[];
  onSave: (announcement: Announcement) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  saving: boolean;
}

export const AnnouncementsManager: React.FC<AnnouncementsManagerProps> = ({
  currentUser,
  employees,
  announcements,
  onSave,
  onDelete,
  saving,
}) => {
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [targetType, setTargetType] = useState<'semua' | 'tertentu'>('semua');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState('');

  const targetableEmployees = employees.filter((e) => e.level !== 'Admin');

  const toggleEmployee = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice('');
    if (!judul.trim() || !isi.trim()) return;
    if (targetType === 'tertentu' && selectedIds.length === 0) {
      setNotice('Pilih minimal satu Guru atau TAS penerima pengumuman.');
      return;
    }

    const targetNames =
      targetType === 'tertentu'
        ? targetableEmployees
            .filter((emp) => selectedIds.includes(emp.id))
            .map((emp) => emp.nama)
        : [];

    const ann: Announcement = {
      id: `ann-${Date.now()}`,
      judul: judul.trim(),
      isi: isi.trim(),
      targetType,
      targetEmployeeIds: targetType === 'tertentu' ? selectedIds : [],
      targetNames,
      authorName: currentUser.nama,
      authorLevel: currentUser.level,
      createdAt: new Date().toISOString(),
    };

    await onSave(ann);
    setJudul('');
    setIsi('');
    setTargetType('semua');
    setSelectedIds([]);
    setNotice('Pengumuman berhasil dikirim.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <div className="lg:col-span-2 bg-white border border-sky-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <Megaphone className="w-5 h-5 text-sky-600" />
          <h2 className="text-lg font-bold text-slate-900">Buat Pengumuman</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="ann-judul" className="block text-sm font-medium text-slate-700 mb-1.5">
              Judul Pengumuman
            </label>
            <input
              id="ann-judul"
              type="text"
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Jadwal Rapat Dewan Guru"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm"
            />
          </div>

          <div>
            <label htmlFor="ann-isi" className="block text-sm font-medium text-slate-700 mb-1.5">
              Isi Pengumuman
            </label>
            <textarea
              id="ann-isi"
              rows={4}
              required
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis pengumuman lengkap untuk guru dan tenaga administrasi..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Tujuan Pengumuman
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTargetType('semua')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  targetType === 'semua'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                }`}
              >
                Semua Guru & TAS
              </button>
              <button
                type="button"
                onClick={() => setTargetType('tertentu')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  targetType === 'tertentu'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                }`}
              >
                Pegawai Tertentu
              </button>
            </div>
          </div>

          {targetType === 'tertentu' && (
            <div className="border border-slate-200 rounded-xl p-3 max-h-48 overflow-y-auto space-y-1.5 bg-slate-50/70">
              {targetableEmployees.map((emp) => (
                <label
                  key={emp.id}
                  className="flex items-center gap-2.5 text-xs text-slate-800 cursor-pointer py-1 px-1.5 rounded hover:bg-white"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(emp.id)}
                    onChange={() => toggleEmployee(emp.id)}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span className="font-medium truncate">{emp.nama}</span>
                  <span className="text-slate-500 ml-auto shrink-0">{emp.level}</span>
                </label>
              ))}
            </div>
          )}

          {notice && (
            <p className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            <Send className="w-4 h-4" />
            {saving ? 'Mengirim...' : 'Kirim Pengumuman'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">Daftar Pengumuman Aktif</h3>
        {announcements.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">Belum ada pengumuman tersimpan.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {announcements.map((ann) => (
              <div key={ann.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-900">{ann.judul}</h4>
                  <p className="text-sm text-slate-600 whitespace-pre-line">{ann.isi}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
                    <span>{ann.authorName} ({ann.authorLevel})</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateTimeIndo(ann.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Target:{' '}
                      {ann.targetType === 'semua'
                        ? 'Semua Guru & TAS'
                        : ann.targetNames.join(', ')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDelete(ann.id)}
                  title="Hapus pengumuman"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
