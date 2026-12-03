import React, { useEffect, useRef, useState } from 'react';
import { CalendarOff, CheckCircle2, Clock, Save } from 'lucide-react';
import { getDayNameIndo, getHolidayInfo } from '../data/holidays';
import { ATTENDANCE_STATUSES, MONTHS_ID } from '../data/seed';
import { AttendanceRecord, AttendanceStatus, CustomHoliday, Employee } from '../types';
import { formatDateIndo, getCurrentTimeHHmm, getTodayIso } from '../utils/formatters';
import { TimePickerInput } from './CircularTimePicker';
import { SignaturePad } from './SignaturePad';

interface AttendanceFormProps {
  currentUser: Employee;
  attendance: AttendanceRecord[];
  customHolidays?: CustomHoliday[];
  onSave: (record: AttendanceRecord) => Promise<void>;
  saving: boolean;
}

export const AttendanceForm: React.FC<AttendanceFormProps> = ({
  currentUser,
  attendance,
  customHolidays = [],
  onSave,
  saving,
}) => {
  const [tanggal, setTanggal] = useState<string>(getTodayIso());
  const [jamDatang, setJamDatang] = useState<string>(getCurrentTimeHHmm());
  const [jamPulang, setJamPulang] = useState<string>('');
  const [parafDatang, setParafDatang] = useState<string>('');
  const [parafPulang, setParafPulang] = useState<string>('');
  const [keterangan, setKeterangan] = useState<AttendanceStatus>('Hadir');
  const [catatan, setCatatan] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string>('');

  const isDirtyRef = useRef<boolean>(false);
  const lastContextRef = useRef<string>('');
  const lastRecordSigRef = useRef<string>('');

  // Load initial/existing record ONLY when date/user changes or when a genuinely new DB record arrives while form is not being edited
  useEffect(() => {
    const contextKey = `${currentUser.id}|${tanggal}`;
    const contextChanged = lastContextRef.current !== contextKey;

    const existing = attendance.find(
      (a) => a.employeeId === currentUser.id && a.tanggal === tanggal
    );
    const recordSig = existing
      ? `${contextKey}|${existing.updatedAt}|${existing.keterangan}|${existing.jamDatang}|${existing.jamPulang}|${existing.parafDatang || ''}|${existing.parafPulang || ''}|${existing.catatan || ''}`
      : `${contextKey}|none`;

    if (contextChanged) {
      lastContextRef.current = contextKey;
      isDirtyRef.current = false;
      setSavedNotice('');
    } else {
      if (isDirtyRef.current) return;
      if (lastRecordSigRef.current === recordSig) return;
    }

    lastRecordSigRef.current = recordSig;
    const nowTime = getCurrentTimeHHmm();

    if (existing) {
      setKeterangan(existing.keterangan);
      setCatatan(existing.catatan || '');
      if (existing.keterangan === 'Hadir') {
        setJamDatang(existing.jamDatang && existing.jamDatang !== '-' ? existing.jamDatang : nowTime);
        setJamPulang(
          existing.jamPulang && existing.jamPulang !== '-' ? existing.jamPulang : nowTime
        );
        setParafDatang(existing.parafDatang || '');
        setParafPulang(existing.parafPulang || '');
      } else {
        setJamDatang(existing.jamDatang || '-');
        setJamPulang(existing.jamPulang || '-');
        setParafDatang('');
        setParafPulang('');
      }
    } else {
      setKeterangan('Hadir');
      setCatatan('');
      setJamDatang(nowTime);
      setJamPulang('');
      setParafDatang('');
      setParafPulang('');
    }
  }, [tanggal, currentUser.id, attendance]);

  const handleStatusChange = (status: AttendanceStatus) => {
    isDirtyRef.current = true;
    setKeterangan(status);
    if (status === 'Hadir') {
      if (!jamDatang || jamDatang === '-') {
        setJamDatang(getCurrentTimeHHmm());
      }
    } else {
      setJamDatang('-');
      setJamPulang('-');
      setParafDatang('');
      setParafPulang('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice('');

    const recordId = `att-${currentUser.id}-${tanggal}`;
    const cleanDatang =
      keterangan === 'Hadir' ? jamDatang.trim() || getCurrentTimeHHmm() : jamDatang.trim() || '-';
    const cleanPulang =
      keterangan === 'Hadir' ? jamPulang.trim() || '-' : jamPulang.trim() || '-';
    const cleanParafDatang = keterangan === 'Hadir' ? parafDatang : '';
    const cleanParafPulang = keterangan === 'Hadir' ? parafPulang : '';

    const record: AttendanceRecord = {
      id: recordId,
      employeeId: currentUser.id,
      nama: currentUser.nama,
      nip: currentUser.nip || '-',
      golRuang: currentUser.golRuang || '-',
      jabatan: currentUser.jabatan || '-',
      level: currentUser.level,
      tanggal,
      jamDatang: cleanDatang,
      jamPulang: cleanPulang,
      parafDatang: cleanParafDatang,
      parafPulang: cleanParafPulang,
      keterangan,
      catatan: catatan.trim(),
      updatedBy: currentUser.nama,
      updatedAt: new Date().toISOString(),
    };

    await onSave(record);
    isDirtyRef.current = false;
    lastRecordSigRef.current = `${currentUser.id}|${tanggal}|${record.updatedAt}|${record.keterangan}|${record.jamDatang}|${record.jamPulang}|${record.parafDatang || ''}|${record.parafPulang || ''}|${record.catatan || ''}`;
    setSavedNotice(`Absensi tanggal ${formatDateIndo(tanggal)} berhasil disimpan.`);
  };

  const [yearStr, monthStr, dayStr] = tanggal.split('-');
  const monthName = MONTHS_ID[Number(monthStr) - 1] || monthStr;
  const holidayInfo = getHolidayInfo(tanggal, customHolidays);
  const dayName = getDayNameIndo(tanggal);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-sky-200 rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-xl font-bold text-slate-900">Formulir Absensi Pegawai</h2>
          <p className="text-sm text-slate-500 mt-1">
            Identitas pegawai diambil otomatis dari database sekolah. Jam absen terisi otomatis dan
            dapat Anda ubah jika diperlukan.
          </p>
        </div>

        {/* Auto-populated Identity from Database */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-sky-50/70 border border-sky-100 rounded-xl p-4">
          <div>
            <p className="text-xs text-slate-500">Nama Lengkap</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">{currentUser.nama}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">NIP / NIPPPK</p>
            <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              {currentUser.nip || '-'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Golongan / Ruang</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">
              {currentUser.golRuang || '-'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Jabatan & Level</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">
              {currentUser.jabatan} ({currentUser.level})
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Tanggal, Bulan, Tahun */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label htmlFor="absen-tanggal" className="block text-sm font-medium text-slate-700 mb-1.5">
                Tanggal, Bulan, Tahun
              </label>
              <input
                id="absen-tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm text-slate-900 tabular-nums"
              />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 flex items-center justify-between">
              <span className="text-xs text-slate-500">Terpilih:</span>
              <span className="font-semibold tabular-nums">
                {dayName}, {Number(dayStr)} {monthName} {yearStr}
              </span>
            </div>
          </div>

          {holidayInfo && (
            <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              <CalendarOff className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Hari Libur: {holidayInfo.name}
                </p>
                <p className="text-xs text-rose-700 mt-0.5">
                  Sabtu, Minggu, dan Hari Libur Nasional berstatus hari libur sekolah. Anda tetap
                  dapat menyimpan absensi apabila sedang bertugas khusus/piket.
                </p>
              </div>
            </div>
          )}

          {/* Keterangan Hadir / Tidak Hadir */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Keterangan Kehadiran
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {ATTENDANCE_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleStatusChange(status)}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border text-center transition-colors ${
                    keterangan === status
                      ? status === 'Hadir'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50/50'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Jam Datang & Jam Pulang */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="jam-datang" className="text-sm font-medium text-slate-700">
                  Absen Datang (Jam)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    isDirtyRef.current = true;
                    setJamDatang(getCurrentTimeHHmm());
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Jam Sekarang
                </button>
              </div>
              <TimePickerInput
                id="jam-datang"
                title="Pilih Jam Datang"
                value={jamDatang}
                placeholder="07:30 atau -"
                allowDash
                onChange={(nextVal) => {
                  isDirtyRef.current = true;
                  setJamDatang(nextVal);
                }}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="jam-pulang" className="text-sm font-medium text-slate-700">
                  Absen Pulang (Jam)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    isDirtyRef.current = true;
                    setJamPulang(getCurrentTimeHHmm());
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Jam Sekarang
                </button>
              </div>
              <TimePickerInput
                id="jam-pulang"
                title="Pilih Jam Pulang"
                value={jamPulang}
                placeholder="14:00 atau -"
                allowDash
                onChange={(nextVal) => {
                  isDirtyRef.current = true;
                  setJamPulang(nextVal);
                }}
              />
            </div>
          </div>

          {/* Paraf Datang & Paraf Pulang */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SignaturePad
              label="Paraf Datang"
              value={parafDatang}
              disabled={keterangan !== 'Hadir'}
              onChange={(dataUrl) => {
                isDirtyRef.current = true;
                setParafDatang(dataUrl);
              }}
            />
            <SignaturePad
              label="Paraf Pulang"
              value={parafPulang}
              disabled={keterangan !== 'Hadir'}
              onChange={(dataUrl) => {
                isDirtyRef.current = true;
                setParafPulang(dataUrl);
              }}
            />
          </div>

          {/* Catatan opsional */}
          <div>
            <label htmlFor="absen-catatan" className="block text-sm font-medium text-slate-700 mb-1.5">
              Catatan Tambahan (Opsional)
            </label>
            <input
              id="absen-catatan"
              type="text"
              value={catatan}
              onChange={(e) => {
                isDirtyRef.current = true;
                setCatatan(e.target.value);
              }}
              placeholder="Contoh: Surat tugas dinas / keterangan sakit"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm text-slate-900"
            />
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-start w-full">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Simpan Absensi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
