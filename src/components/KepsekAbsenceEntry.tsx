import React, { useState } from 'react';
import { CalendarOff, CheckCircle2, Save, UserMinus } from 'lucide-react';
import { getHolidayInfo } from '../data/holidays';
import { ATTENDANCE_STATUSES } from '../data/seed';
import { AttendanceRecord, AttendanceStatus, CustomHoliday, Employee } from '../types';
import { formatDateIndo, getTodayIso } from '../utils/formatters';
import { TimePickerInput } from './CircularTimePicker';

interface KepsekAbsenceEntryProps {
  currentUser: Employee;
  employees: Employee[];
  attendance: AttendanceRecord[];
  customHolidays?: CustomHoliday[];
  onSave: (record: AttendanceRecord) => Promise<void>;
  saving: boolean;
}

export const KepsekAbsenceEntry: React.FC<KepsekAbsenceEntryProps> = ({
  currentUser,
  employees,
  attendance,
  customHolidays = [],
  onSave,
  saving,
}) => {
  const staffList = employees.filter(
    (e) => e.level === 'Guru' || e.level === 'TAS' || e.level === 'Kepsek'
  );
  const [selectedEmpId, setSelectedEmpId] = useState<string>(staffList[0]?.id || '');
  const [tanggal, setTanggal] = useState<string>(getTodayIso());
  const [keterangan, setKeterangan] = useState<AttendanceStatus>('Sakit');
  const [jamDatang, setJamDatang] = useState<string>('-');
  const [jamPulang, setJamPulang] = useState<string>('-');
  const [catatan, setCatatan] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const selectedEmp = staffList.find((e) => e.id === selectedEmpId);

  const recordedTodayIds = new Set(
    attendance.filter((a) => a.tanggal === tanggal).map((a) => a.employeeId)
  );
  const notRecordedList = staffList.filter((e) => !recordedTodayIds.has(e.id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmp) return;
    setNotice('');

    const record: AttendanceRecord = {
      id: `att-${selectedEmp.id}-${tanggal}`,
      employeeId: selectedEmp.id,
      nama: selectedEmp.nama,
      nip: selectedEmp.nip || '-',
      golRuang: selectedEmp.golRuang || '-',
      jabatan: selectedEmp.jabatan || '-',
      level: selectedEmp.level,
      tanggal,
      jamDatang: jamDatang.trim() || '-',
      jamPulang: jamPulang.trim() || '-',
      keterangan,
      catatan: catatan.trim(),
      updatedBy: `${currentUser.nama} (${currentUser.level})`,
      updatedAt: new Date().toISOString(),
    };

    await onSave(record);
    setNotice(
      `Status "${keterangan}" untuk ${selectedEmp.nama} pada ${formatDateIndo(tanggal)} berhasil disimpan.`
    );
    setCatatan('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-white border border-sky-200 rounded-2xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <UserMinus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Input Absen Pegawai Tidak Hadir
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Catat keterangan Sakit, Izin, Tanpa Keterangan, Tugas Luar, atau Meninggalkan Tugas
              untuk Guru dan TAS.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="kepsek-emp" className="block text-sm font-medium text-slate-700 mb-1.5">
                Pilih Guru / TAS
              </label>
              <select
                id="kepsek-emp"
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm text-slate-900 bg-white"
              >
                {staffList.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama} ({emp.level})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="kepsek-tgl" className="block text-sm font-medium text-slate-700 mb-1.5">
                Tanggal Absensi
              </label>
              <input
                id="kepsek-tgl"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm text-slate-900 tabular-nums"
              />
            </div>
          </div>

          {(() => {
            const holiday = getHolidayInfo(tanggal, customHolidays);
            if (!holiday) return null;
            return (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800">
                <CalendarOff className="w-4 h-4 shrink-0" />
                <span>
                  Tanggal terpilih adalah hari libur: <strong>{holiday.name}</strong>
                </span>
              </div>
            );
          })()}

          {selectedEmp && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-sky-50/70 border border-sky-100 rounded-xl p-3.5 text-xs">
              <div>
                <span className="text-slate-500 block">NIP / NIPPPK</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {selectedEmp.nip || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Golongan / Ruang</span>
                <span className="font-semibold text-slate-900">{selectedEmp.golRuang || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Jabatan</span>
                <span className="font-semibold text-slate-900">{selectedEmp.jabatan}</span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Keterangan Ketidakhadiran / Kehadiran
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ATTENDANCE_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setKeterangan(status);
                    if (status !== 'Hadir') {
                      setJamDatang('-');
                      setJamPulang('-');
                    } else {
                      setJamDatang('07:30');
                      setJamPulang('14:00');
                    }
                  }}
                  className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                    keterangan === status
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="kepsek-datang" className="block text-xs font-medium text-slate-600 mb-1">
                Jam Datang (Opsional)
              </label>
              <TimePickerInput
                id="kepsek-datang"
                title="Pilih Jam Datang"
                value={jamDatang}
                placeholder="-"
                allowDash
                onChange={setJamDatang}
                className="py-2"
              />
            </div>
            <div>
              <label htmlFor="kepsek-pulang" className="block text-xs font-medium text-slate-600 mb-1">
                Jam Pulang (Opsional)
              </label>
              <TimePickerInput
                id="kepsek-pulang"
                title="Pilih Jam Pulang"
                value={jamPulang}
                placeholder="-"
                allowDash
                onChange={setJamPulang}
                className="py-2"
              />
            </div>
          </div>

          <div>
            <label htmlFor="kepsek-catatan" className="block text-sm font-medium text-slate-700 mb-1.5">
              Catatan / Keterangan Tambahan
            </label>
            <input
              id="kepsek-catatan"
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Rapat dinas luar / izin keluarga"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm"
            />
          </div>

          {notice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving || !selectedEmp}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Keterangan'}
            </button>
          </div>
        </form>
      </div>

      {/* Quick list of staff who haven't recorded attendance on selected date */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Belum Absen ({formatDateIndo(tanggal)})
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Klik nama di bawah untuk langsung memilih pegawai
          </p>
        </div>

        {notRecordedList.length === 0 ? (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            Seluruh pegawai sudah memiliki catatan absensi pada tanggal ini.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {notRecordedList.map((emp) => (
              <button
                key={emp.id}
                type="button"
                onClick={() => setSelectedEmpId(emp.id)}
                className={`w-full text-left py-2.5 px-2 rounded-lg transition-colors flex items-center justify-between gap-2 ${
                  selectedEmpId === emp.id ? 'bg-sky-50 text-sky-900' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{emp.nama}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {emp.level} · {emp.jabatan}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-sky-700 shrink-0">Pilih</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
