import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Employee, RoleLevel } from '../types';

interface EmployeesManagerProps {
  employees: Employee[];
  onUpsert: (employee: Employee) => Promise<void>;
  onBulkUpsert: (employees: Employee[]) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  saving: boolean;
}

const LEVELS: RoleLevel[] = ['Admin', 'Kepsek', 'Guru', 'TAS'];

function normalizeLevel(raw: string): RoleLevel {
  const clean = (raw || '').trim().toLowerCase();
  if (clean === 'admin' || clean === 'administrator') return 'Admin';
  if (clean.includes('kepsek') || clean.includes('kepala')) return 'Kepsek';
  if (clean === 'tas' || clean.includes('administrasi') || clean.includes('tu')) return 'TAS';
  return 'Guru';
}

function parseBulkLines(text: string): Employee[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Employee[] = [];
  const nowIso = new Date().toISOString();

  lines.forEach((line, idx) => {
    // Support Tab (Excel/Google Sheet copy-paste), Semicolon, or Comma
    const delimiter = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));

    // Skip header line
    if (
      idx === 0 &&
      cols[0] &&
      cols[0].toLowerCase().includes('nama') &&
      (cols[1] || '').toLowerCase().includes('nip')
    ) {
      return;
    }

    const nama = cols[0] || '';
    if (!nama) return;

    const nip = cols[1] || '-';
    const golRuang = cols[2] || '-';
    const jabatan = cols[3] || 'Guru Mata Pelajaran';
    const level = normalizeLevel(cols[4] || 'Guru');
    const rawUsername = cols[5] || nip.replace(/\s+/g, '') || `user${Date.now()}${idx}`;
    const username = rawUsername === '-' ? nama.toLowerCase().replace(/\s+/g, '') : rawUsername;

    parsed.push({
      id: `emp-${username.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now()}-${idx}`,
      nama,
      nip,
      golRuang,
      jabatan,
      level,
      username,
      createdAt: nowIso,
    });
  });

  return parsed;
}

export const EmployeesManager: React.FC<EmployeesManagerProps> = ({
  employees,
  onUpsert,
  onBulkUpsert,
  onDelete,
  saving,
}) => {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'Semua' | RoleLevel>('Semua');
  const [showForm, setShowForm] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [notice, setNotice] = useState('');

  // Single employee form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState('');
  const [nip, setNip] = useState('');
  const [golRuang, setGolRuang] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [level, setLevel] = useState<RoleLevel>('Guru');
  const [username, setUsername] = useState('');

  // Bulk import state
  const [bulkText, setBulkText] = useState('');
  const bulkPreview = useMemo(() => parseBulkLines(bulkText), [bulkText]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (levelFilter !== 'Semua' && e.level !== levelFilter) return false;
      if (!q) return true;
      return (
        e.nama.toLowerCase().includes(q) ||
        e.nip.toLowerCase().includes(q) ||
        e.jabatan.toLowerCase().includes(q) ||
        e.username.toLowerCase().includes(q)
      );
    });
  }, [employees, search, levelFilter]);

  const openAddForm = () => {
    setEditingId(null);
    setNama('');
    setNip('');
    setGolRuang('');
    setJabatan('');
    setLevel('Guru');
    setUsername('');
    setShowForm(true);
    setShowBulk(false);
  };

  const openEditForm = (emp: Employee) => {
    setEditingId(emp.id);
    setNama(emp.nama);
    setNip(emp.nip);
    setGolRuang(emp.golRuang);
    setJabatan(emp.jabatan);
    setLevel(emp.level);
    setUsername(emp.username);
    setShowForm(true);
    setShowBulk(false);
  };

  const handleNipChange = (val: string) => {
    setNip(val);
    if (!editingId) {
      setUsername(val.replace(/\s+/g, ''));
    }
  };

  const handleSaveSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !username.trim()) return;
    setNotice('');

    const payload: Employee = {
      id: editingId || `emp-${Date.now()}`,
      nama: nama.trim(),
      nip: nip.trim() || '-',
      golRuang: golRuang.trim() || '-',
      jabatan: jabatan.trim() || level,
      level,
      username: username.trim().replace(/\s+/g, ''),
      createdAt: new Date().toISOString(),
    };

    await onUpsert(payload);
    setShowForm(false);
    setNotice(
      editingId
        ? `Data pegawai "${payload.nama}" berhasil diperbarui.`
        : `Pegawai baru "${payload.nama}" berhasil ditambahkan.`
    );
  };

  const handleSaveBulk = async () => {
    if (bulkPreview.length === 0) return;
    setNotice('');
    await onBulkUpsert(bulkPreview);
    setBulkText('');
    setShowBulk(false);
    setNotice(`${bulkPreview.length} data pegawai berhasil ditambahkan secara masal.`);
  };

  const handleDownloadTemplate = () => {
    const csvContent = [
      'Nama;NIP/NIPPPK;Gol/Ruang;Jabatan;Level;Username',
      'Drs. Budi Santoso;19750101 200501 1 001;Pembina / IV.a;Guru PPKn;Guru;197501012005011001',
      'Siti Aminah, S.Pd;19880512 201903 2 005;Penata Muda / III.a;Guru Bahasa Inggris;Guru;198805122019032005',
      'Rahmat Hidayat;19920310 202321 1 004;Terampil / VII;Staf Tata Usaha;TAS;199203102023211004',
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Template_Input_Masal_Pegawai.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result;
      if (typeof content === 'string') {
        setBulkText(content);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar Header */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Manajemen Data Pegawai</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Total terdaftar: {employees.length} akun ·{' '}
            {employees.filter((e) => e.level === 'Kepsek' || e.level === 'Guru').length} Kepsek &
            Guru · {employees.filter((e) => e.level === 'TAS').length} TAS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowBulk((v) => !v);
              setShowForm(false);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Input Masal Pegawai
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Pegawai
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice('')} className="text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Single Employee Form */}
      {showForm && (
        <form
          onSubmit={handleSaveSingle}
          className="bg-white border border-sky-300 rounded-2xl p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Data Pegawai' : 'Tambah Pegawai Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap & Gelar
              </label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Nurhayati Latjuba, S.Pd"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP / NIPPPK
              </label>
              <input
                type="text"
                value={nip}
                onChange={(e) => handleNipChange(e.target.value)}
                placeholder="Contoh: 19820615 200903 2 004"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Golongan / Ruang
              </label>
              <input
                type="text"
                value={golRuang}
                onChange={(e) => setGolRuang(e.target.value)}
                placeholder="Contoh: Penata Tk. I / III.d"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Jabatan</label>
              <input
                type="text"
                required
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                placeholder="Contoh: Guru Matematika / Staf TU"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:border-sky-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Level Akses</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as RoleLevel)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Username Login (NIP/NIPPPK)
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Otomatis dari NIP tanpa spasi"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:border-sky-500 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pegawai'}
            </button>
          </div>
        </form>
      )}

      {/* Bulk Input Panel */}
      {showBulk && (
        <div className="bg-white border border-sky-300 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Input Masal Data Pegawai (Excel / CSV)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Format kolom berurutan: <strong>Nama ; NIP/NIPPPK ; Gol/Ruang ; Jabatan ; Level ; Username</strong>. Anda dapat langsung copy-paste baris dari Excel atau unggah file CSV.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold border border-sky-200"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh Template CSV
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Unggah CSV
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => setShowBulk(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={`Tempel data dari Excel / CSV di sini, misalnya:\nDrs. Budi Santoso\t19750101 200501 1 001\tPembina / IV.a\tGuru PPKn\tGuru\t197501012005011001\nRahmat Hidayat\t19920310 202321 1 004\tTerampil / VII\tStaf Tata Usaha\tTAS\t199203102023211004`}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono focus:border-sky-500 outline-none"
          />

          {bulkPreview.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-sky-800">
                Pratinjau Data Terbaca ({bulkPreview.length} pegawai):
              </p>
              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-56">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-sky-50 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">No</th>
                      <th className="py-2 px-3">Nama</th>
                      <th className="py-2 px-3">NIP/NIPPPK</th>
                      <th className="py-2 px-3">Gol/Ruang</th>
                      <th className="py-2 px-3">Jabatan</th>
                      <th className="py-2 px-3">Level</th>
                      <th className="py-2 px-3">Username</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bulkPreview.map((emp, i) => (
                      <tr key={emp.id}>
                        <td className="py-1.5 px-3 tabular-nums">{i + 1}</td>
                        <td className="py-1.5 px-3 font-medium">{emp.nama}</td>
                        <td className="py-1.5 px-3 font-mono tabular-nums">{emp.nip}</td>
                        <td className="py-1.5 px-3">{emp.golRuang}</td>
                        <td className="py-1.5 px-3">{emp.jabatan}</td>
                        <td className="py-1.5 px-3 font-semibold">{emp.level}</td>
                        <td className="py-1.5 px-3 font-mono tabular-nums">{emp.username}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowBulk(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={saving || bulkPreview.length === 0}
              onClick={handleSaveBulk}
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-semibold"
            >
              {saving ? 'Menyimpan...' : `Simpan ${bulkPreview.length} Pegawai`}
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter + Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIP/NIPPPK, jabatan..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:border-sky-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(['Semua', ...LEVELS] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  levelFilter === lvl
                    ? 'bg-white text-sky-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-sky-50/70 text-slate-700 border-b border-slate-200 text-xs">
                <th className="py-3 px-4 font-semibold">No</th>
                <th className="py-3 px-4 font-semibold">Nama</th>
                <th className="py-3 px-4 font-semibold">NIP / NIPPPK</th>
                <th className="py-3 px-4 font-semibold">Gol/Ruang & Jabatan</th>
                <th className="py-3 px-4 font-semibold">Level</th>
                <th className="py-3 px-4 font-semibold">Username</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Tidak ada data pegawai yang sesuai pencarian.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp, idx) => (
                  <tr key={emp.id} className="hover:bg-sky-50/40">
                    <td className="py-3 px-4 tabular-nums text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{emp.nama}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 text-xs">
                      {emp.nip || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <span className="font-medium">{emp.jabatan}</span>
                      <span className="block text-xs text-slate-500">{emp.golRuang || '-'}</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-sky-800">{emp.level}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700">
                      {emp.username}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditForm(emp)}
                        title="Edit pegawai"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-sky-700 hover:bg-sky-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (emp.id === 'emp-admin-1') return;
                          onDelete(emp.id);
                        }}
                        disabled={emp.id === 'emp-admin-1'}
                        title={
                          emp.id === 'emp-admin-1'
                            ? 'Admin utama tidak dapat dihapus'
                            : 'Hapus pegawai'
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
