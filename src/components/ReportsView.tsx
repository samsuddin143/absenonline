import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Download, Printer, Trash2 } from 'lucide-react';
import {
  WeekRange,
  getDatesInMonth,
  getDayNameIndo,
  getHolidayInfo,
  getPeriodCalendarStats,
  getWeeksInMonth,
} from '../data/holidays';
import { MONTHS_ID } from '../data/seed';
import {
  AttendanceRecord,
  Employee,
  KopSettings,
  PdfPaperSize,
  ReportFilter,
  ReportViewMode,
} from '../types';
import {
  formatDateIndo,
  formatDateShortIndo,
  getReportTitleConfig,
  getTodayIso,
  resolveSignatureDate,
} from '../utils/formatters';
import {
  DetailDisplayRow,
  SummaryRow,
  downloadAttendancePdf,
  getStatusShortCode,
} from '../utils/pdfExport';
import { SchoolLogo } from './SchoolLogo';

interface ReportsViewProps {
  currentUser: Employee;
  employees: Employee[];
  attendance: AttendanceRecord[];
  settings: KopSettings;
  onDeleteAttendance?: (id: string) => Promise<void>;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  currentUser,
  employees,
  attendance,
  settings,
  onDeleteAttendance,
}) => {
  const now = new Date();
  const isPersonalOnly = currentUser.level === 'Guru' || currentUser.level === 'TAS';
  const canPrintPdf = currentUser.level === 'Admin' || currentUser.level === 'Kepsek';

  const defaultWeekNum = String(Math.min(5, Math.ceil(now.getDate() / 7)));

  const [filter, setFilter] = useState<ReportFilter>(isPersonalOnly ? 'perorang' : 'semua');
  const [selectedEmpId, setSelectedEmpId] = useState<string>(
    isPersonalOnly
      ? currentUser.id
      : employees.find((e) => e.level !== 'Admin')?.id || currentUser.id
  );
  const [monthIndex, setMonthIndex] = useState<number>(now.getMonth());
  const [year, setYear] = useState<number>(now.getFullYear());
  const [selectedWeek, setSelectedWeek] = useState<string>(defaultWeekNum); // 'all' | '1'..'5'
  const [specificDate, setSpecificDate] = useState<string>('');
  const [viewMode, setViewMode] = useState<ReportViewMode>('matriks');
  const [paperSize, setPaperSize] = useState<PdfPaperSize>('f4');
  const [showHolidaysInTable, setShowHolidaysInTable] = useState<boolean>(true);
  const [downloading, setDownloading] = useState(false);
  const [sigDateMode, setSigDateMode] = useState<'otomatis' | 'manual'>(
    settings.tanggalTtdMode === 'manual' ? 'manual' : 'otomatis'
  );
  const [sigDateManual, setSigDateManual] = useState<string>(
    settings.tanggalTtdManual || getTodayIso()
  );

  useEffect(() => {
    setSigDateMode(settings.tanggalTtdMode === 'manual' ? 'manual' : 'otomatis');
    setSigDateManual(settings.tanggalTtdManual || getTodayIso());
  }, [settings.tanggalTtdMode, settings.tanggalTtdManual]);

  const effectiveSignatureDate = useMemo(
    () => resolveSignatureDate(sigDateMode, sigDateManual),
    [sigDateMode, sigDateManual]
  );

  const weeksInMonth = useMemo(() => getWeeksInMonth(year, monthIndex), [year, monthIndex]);

  const activeWeekRange = useMemo(() => {
    if (specificDate || selectedWeek === 'all') return undefined;
    const weekNum = Number(selectedWeek);
    return weeksInMonth.find((w) => w.weekNumber === weekNum);
  }, [specificDate, selectedWeek, weeksInMonth]);

  const weeksToRender: WeekRange[] = useMemo(() => {
    if (specificDate) {
      return [
        {
          weekNumber: 0,
          label: `Tanggal ${formatDateIndo(specificDate)}`,
          shortRange: formatDateIndo(specificDate),
          dayRangeLabel: specificDate.split('-')[2],
          startDate: specificDate,
          endDate: specificDate,
          dates: [specificDate],
        },
      ];
    }
    if (activeWeekRange) return [activeWeekRange];
    return weeksInMonth;
  }, [specificDate, activeWeekRange, weeksInMonth]);

  const periodDates = useMemo(() => {
    if (specificDate) return [specificDate];
    if (activeWeekRange) return activeWeekRange.dates;
    return getDatesInMonth(year, monthIndex);
  }, [specificDate, activeWeekRange, year, monthIndex]);

  const customHolidays = settings.customHolidays || [];

  const periodStats = useMemo(
    () => getPeriodCalendarStats(periodDates, customHolidays),
    [periodDates, customHolidays]
  );

  const nonAdminEmployees = useMemo(
    () => employees.filter((e) => e.level !== 'Admin'),
    [employees]
  );

  const effectiveFilter: ReportFilter = isPersonalOnly ? 'perorang' : filter;
  const effectiveEmpId = isPersonalOnly ? currentUser.id : selectedEmpId;

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === effectiveEmpId),
    [employees, effectiveEmpId]
  );

  const filteredEmployees = useMemo(() => {
    if (effectiveFilter === 'kepsek_guru') {
      return nonAdminEmployees.filter((e) => e.level === 'Kepsek' || e.level === 'Guru');
    }
    if (effectiveFilter === 'tas') {
      return nonAdminEmployees.filter((e) => e.level === 'TAS');
    }
    if (effectiveFilter === 'perorang') {
      return nonAdminEmployees.filter((e) => e.id === effectiveEmpId);
    }
    return nonAdminEmployees;
  }, [nonAdminEmployees, effectiveFilter, effectiveEmpId]);

  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  const attendanceLookup = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    attendance.forEach((rec) => {
      map.set(`${rec.employeeId}_${rec.tanggal}`, rec);
    });
    return map;
  }, [attendance]);

  const detailRecords = useMemo(() => {
    const allowedIds = new Set(filteredEmployees.map((e) => e.id));
    return attendance
      .filter((rec) => {
        if (!allowedIds.has(rec.employeeId)) return false;
        if (specificDate) return rec.tanggal === specificDate;
        if (activeWeekRange) {
          return (
            rec.tanggal >= activeWeekRange.startDate &&
            rec.tanggal <= activeWeekRange.endDate
          );
        }
        return rec.tanggal.startsWith(monthPrefix);
      })
      .sort((a, b) => {
        if (a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal);
        return a.nama.localeCompare(b.nama);
      });
  }, [attendance, filteredEmployees, monthPrefix, specificDate, activeWeekRange]);

  const detailRows: DetailDisplayRow[] = useMemo(() => {
    if (!showHolidaysInTable) {
      return detailRecords.map((record) => ({ kind: 'record', record }));
    }

    const recordsByDate = new Map<string, AttendanceRecord[]>();
    detailRecords.forEach((rec) => {
      const list = recordsByDate.get(rec.tanggal) || [];
      list.push(rec);
      recordsByDate.set(rec.tanggal, list);
    });

    const combined: DetailDisplayRow[] = [];
    const sortedDates = [...periodDates].sort((a, b) => b.localeCompare(a));

    sortedDates.forEach((date) => {
      const recs = recordsByDate.get(date) || [];
      const holiday = getHolidayInfo(date, customHolidays);
      if (recs.length > 0) {
        recs.forEach((record) => combined.push({ kind: 'record', record }));
      } else if (holiday) {
        combined.push({
          kind: 'holiday',
          date,
          dayName: getDayNameIndo(date),
          holiday,
        });
      }
    });

    return combined;
  }, [detailRecords, showHolidaysInTable, periodDates, customHolidays]);

  const summaryRows: SummaryRow[] = useMemo(() => {
    return filteredEmployees.map((emp) => {
      const empRecs = detailRecords.filter((r) => r.employeeId === emp.id);
      const latestWithTime = empRecs.find((r) => r.jamDatang && r.jamDatang !== '-');
      return {
        employee: emp,
        hadir: empRecs.filter((r) => r.keterangan === 'Hadir').length,
        sakit: empRecs.filter((r) => r.keterangan === 'Sakit').length,
        izin: empRecs.filter((r) => r.keterangan === 'Izin').length,
        tanpaKeterangan: empRecs.filter((r) => r.keterangan === 'Tanpa Keterangan').length,
        tugasLuar: empRecs.filter((r) => r.keterangan === 'Tugas Luar').length,
        meninggalkanTugas: empRecs.filter((r) => r.keterangan === 'Meninggalkan Tugas').length,
        lastJamDatang: latestWithTime?.jamDatang || '-',
        lastJamPulang: latestWithTime?.jamPulang || '-',
      };
    });
  }, [filteredEmployees, detailRecords]);

  const titleCfg = useMemo(
    () =>
      getReportTitleConfig(
        effectiveFilter,
        selectedEmployee,
        monthIndex,
        year,
        specificDate || undefined,
        activeWeekRange
      ),
    [effectiveFilter, selectedEmployee, monthIndex, year, specificDate, activeWeekRange]
  );

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadAttendancePdf({
        settings,
        filter: effectiveFilter,
        viewMode,
        paperSize,
        selectedEmployee,
        filteredEmployees,
        attendance,
        monthIndex,
        year,
        specificDate: specificDate || undefined,
        weekRange: activeWeekRange,
        weeksToRender,
        periodStats,
        detailRows,
        summaryRows,
        signatureDate: effectiveSignatureDate,
      });
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const minYear = Math.min(2024, currentYear - 2, year);
    const maxYear = Math.max(currentYear + 5, year + 2);
    const set = new Set<number>();
    for (let y = minYear; y <= maxYear; y++) {
      set.add(y);
    }
    attendance.forEach((rec) => {
      const y = Number(rec.tanggal.slice(0, 4));
      if (!Number.isNaN(y) && y > 2000) set.add(y);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [year, attendance]);

  const renderKopHeader = (docTitle: string, subtitleText: string) => (
    <>
      <div className="flex items-center justify-between gap-4 pb-3 border-b-[3px] border-slate-900">
        <SchoolLogo
          src={settings.logoKiriUrl}
          alt="Logo Pemerintah Daerah"
          className="w-16 h-16 sm:w-20 sm:h-20"
        />
        <div className="text-center flex-1 px-2">
          <p className="text-xs sm:text-sm font-bold uppercase tracking-wide text-slate-900">
            {settings.pemerintah}
          </p>
          <p className="text-xs sm:text-sm font-bold uppercase tracking-wide text-slate-900">
            {settings.dinas}
          </p>
          <h3 className="text-base sm:text-xl font-extrabold uppercase tracking-tight text-slate-900 mt-0.5">
            {settings.namaSekolah}
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-700 mt-0.5">{settings.alamat}</p>
          {settings.kontak && <p className="text-[11px] text-slate-600">{settings.kontak}</p>}
        </div>
        <SchoolLogo
          src={settings.logoKananUrl}
          alt="Logo Sekolah"
          className="w-16 h-16 sm:w-20 sm:h-20"
        />
      </div>
      <div className="border-b border-slate-900 mt-[2px]" />

      <div className="text-center my-4 space-y-1">
        <h4 className="inline-block text-sm sm:text-base font-extrabold text-slate-900 border-b-2 border-slate-900 pb-0.5">
          {docTitle}
        </h4>
        <p className="text-xs sm:text-sm font-bold uppercase text-slate-900">{subtitleText}</p>
      </div>
    </>
  );

  const renderFooterNotesAndSignature = (holidaysList: { date: string; name: string; type: string }[]) => {
    const specialList = holidaysList.filter((h) => h.type === 'national' || h.type === 'custom');
    return (
      <div className="print-signature mt-6 flex flex-col sm:flex-row sm:items-start justify-between gap-6 text-xs text-slate-900">
        <div className="space-y-1.5">
          <p className="font-bold underline underline-offset-2 uppercase">CATATAN KETERANGAN:</p>
          <div className="grid grid-cols-2 gap-x-8 gap-y-1">
            <span>1. S : SAKIT</span>
            <span>4. TL : TUGAS LUAR</span>
            <span>2. I : IZIN</span>
            <span>5. MT : MENINGGALKAN TUGAS</span>
            <span>3. TK : TANPA KETERANGAN</span>
            <span>6. L : LIBUR (SABTU/MINGGU/NASIONAL)</span>
          </div>
          {specialList.length > 0 && (
            <p className="text-[11px] text-rose-800 font-medium pt-1">
              Libur Nasional / Sekolah:{' '}
              {specialList.map((h) => `${formatDateShortIndo(h.date)} (${h.name})`).join(' · ')}
            </p>
          )}
        </div>

        <div className="w-64 text-left shrink-0 sm:ml-auto">
          <p className="uppercase">
            {settings.kotaTtd || 'Salakan'}, {formatDateIndo(effectiveSignatureDate).toUpperCase()}
          </p>
          <p className="uppercase">{settings.jabatanTtd || 'Kepala Sekolah'},</p>
          <div className="h-14" />
          <p className="font-bold underline underline-offset-4">{settings.namaKepsek}</p>
          <p className="font-mono text-xs tabular-nums mt-0.5">
            NIP. {settings.nipKepsek || '-'}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <style>
        {`@media print { @page { size: ${
          paperSize === 'f4' ? '330mm 215mm' : '297mm 210mm'
        }; margin: 1.27cm; } }`}
      </style>
      {/* Filter & Export Controls */}
      <section className="no-print bg-white border border-sky-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isPersonalOnly ? 'Rekapan Absensi Saya' : 'Rekapan Absensi Keseluruhan'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Format Daftar Hadir Pekanan menampilkan jam datang & pulang per tanggal beserta rekap
              S, I, TK, TL, MT serta penandaan libur Sabtu, Minggu, dan Hari Libur Nasional.
            </p>
          </div>

          {canPrintPdf && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shadow-sm"
              >
                <Download className="w-4 h-4" />
                {downloading ? 'Menyiapkan PDF...' : 'Download PDF'}
              </button>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-sky-800 border border-sky-300 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                Cetak / Print PDF
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {!isPersonalOnly && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Filter Kategori Pegawai
              </label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as ReportFilter)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none"
              >
                <option value="semua">Semua (Kepsek, Guru & TAS)</option>
                <option value="kepsek_guru">Hanya Kepsek & Guru</option>
                <option value="tas">Hanya TAS</option>
                <option value="perorang">Perorang</option>
              </select>
            </div>
          )}

          {!isPersonalOnly && filter === 'perorang' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Pilih Nama Pegawai
              </label>
              <select
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none"
              >
                {nonAdminEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.nama} ({emp.level})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Bulan</label>
            <select
              value={monthIndex}
              onChange={(e) => {
                setMonthIndex(Number(e.target.value));
                setSpecificDate('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none"
            >
              {MONTHS_ID.map((m, idx) => (
                <option key={m} value={idx}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tahun</label>
            <select
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value));
                setSpecificDate('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none tabular-nums"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Filter Per Pekan
            </label>
            <select
              value={selectedWeek}
              onChange={(e) => {
                setSelectedWeek(e.target.value);
                setSpecificDate('');
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none tabular-nums"
            >
              <option value="all">Semua Pekan (1 Bulan)</option>
              {weeksInMonth.map((w) => (
                <option key={w.weekNumber} value={String(w.weekNumber)}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tanggal Spesifik (Opsional)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={specificDate}
                onChange={(e) => {
                  setSpecificDate(e.target.value);
                  if (e.target.value) setSelectedWeek('all');
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none tabular-nums"
              />
              {specificDate && (
                <button
                  type="button"
                  onClick={() => setSpecificDate('')}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 shrink-0"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {canPrintPdf && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Ukuran Kertas PDF / Cetak
                </label>
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value as PdfPaperSize)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none"
                >
                  <option value="f4">F4 / Folio (33 × 21,5 cm · Margin 1,27 cm)</option>
                  <option value="a4">A4 (29,7 × 21 cm · Margin 1,27 cm)</option>
                </select>
              </div>

              <div className="md:col-span-2 lg:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal Tanda Tangan Laporan
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <select
                    value={sigDateMode}
                    onChange={(e) => {
                      const next = e.target.value as 'otomatis' | 'manual';
                      setSigDateMode(next);
                      if (next === 'manual' && !sigDateManual) {
                        setSigDateManual(getTodayIso());
                      }
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none"
                  >
                    <option value="otomatis">
                      Otomatis ({formatDateIndo(getTodayIso())})
                    </option>
                    <option value="manual">Ubah Tanggal (Manual)</option>
                  </select>
                  {sigDateMode === 'manual' && (
                    <input
                      type="date"
                      value={sigDateManual}
                      onChange={(e) => setSigDateManual(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:border-sky-500 outline-none tabular-nums"
                    />
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Calendar Summary Strip */}
        <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
          <div className="flex items-start sm:items-center gap-2 text-slate-700">
            <CalendarDays className="w-4 h-4 text-sky-700 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold text-slate-900">
                Hari Kerja Efektif: {periodStats.workingDays} hari
              </span>
              <span className="mx-1.5 text-slate-400">·</span>
              <span>Sabtu & Minggu Libur ({periodStats.weekendDays} hari)</span>
              {periodStats.specialHolidays.length > 0 && (
                <>
                  <span className="mx-1.5 text-slate-400">·</span>
                  <span className="text-rose-700 font-medium">
                    Libur Nasional:{' '}
                    {periodStats.specialHolidays
                      .map((h) => `${formatDateShortIndo(h.date)} (${h.name})`)
                      .join(', ')}
                  </span>
                </>
              )}
            </div>
          </div>

          {viewMode === 'detail' && (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={showHolidaysInTable}
                onChange={(e) => setShowHolidaysInTable(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span>Tampilkan baris hari libur</span>
            </label>
          )}
        </div>

        {/* View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setViewMode('matriks')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'matriks'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Hadir (Tabel Pekanan)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('detail')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'detail'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Log Detail Harian
            </button>
            <button
              type="button"
              onClick={() => setViewMode('ringkasan')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'ringkasan'
                  ? 'bg-white text-sky-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ringkasan Per Pegawai
            </button>
          </div>

          <p className="text-xs text-slate-500 tabular-nums">
            {viewMode === 'matriks'
              ? `${filteredEmployees.length} pegawai · ${weeksToRender.length} pekan`
              : `${viewMode === 'detail' ? detailRows.length : summaryRows.length} baris data`}
          </p>
        </div>
      </section>

      {/* Printable Official Document Sheet(s) */}
      {viewMode === 'matriks' ? (
        <div className="space-y-6">
          {weeksToRender.map((wk, wkIdx) => {
            const wkTitleCfg = getReportTitleConfig(
              effectiveFilter,
              selectedEmployee,
              monthIndex,
              year,
              specificDate || undefined,
              specificDate ? undefined : wk
            );

            const wkHolidays = wk.dates
              .map((d) => getHolidayInfo(d, customHolidays))
              .filter((h): h is NonNullable<typeof h> => Boolean(h));

            return (
              <section
                key={wk.weekNumber || wk.startDate}
                className={`print-sheet bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm overflow-x-auto ${
                  wkIdx > 0 ? 'print:break-before-page' : ''
                }`}
              >
                <div className="min-w-[1220px] print:min-w-0">
                  {renderKopHeader(wkTitleCfg.documentTitle, wkTitleCfg.subtitle)}

                  <table className="print-table w-full border-collapse text-xs text-slate-900">
                    <thead>
                      <tr className="bg-slate-100">
                        <th
                          rowSpan={2}
                          className="border border-slate-800 py-2 px-2 text-center font-bold w-9"
                        >
                          No
                        </th>
                        <th
                          rowSpan={2}
                          className="border border-slate-800 py-2 px-2.5 text-center font-bold min-w-[175px]"
                        >
                          {wkTitleCfg.nameColumnHeader}
                        </th>
                        <th
                          rowSpan={2}
                          className="border border-slate-800 py-2 px-2 text-center font-bold w-28"
                        >
                          GOL/RUANG
                        </th>
                        <th
                          rowSpan={2}
                          className="border border-slate-800 py-2 px-2 text-center font-bold w-32"
                        >
                          JABATAN
                        </th>

                        {wk.dates.map((isoDate) => {
                          const dayNum = Number(isoDate.split('-')[2]);
                          const hol = getHolidayInfo(isoDate, customHolidays);
                          return (
                            <th
                              key={isoDate}
                              colSpan={4}
                              title={hol ? hol.name : getDayNameIndo(isoDate)}
                              className={`border border-slate-800 py-1.5 px-1 text-center font-bold tabular-nums ${
                                hol ? 'bg-rose-100 text-rose-900' : 'bg-slate-100 text-slate-900'
                              }`}
                            >
                              {dayNum}
                              {hol ? (
                                <span className="block text-[9px] font-semibold leading-tight">
                                  Libur
                                </span>
                              ) : null}
                            </th>
                          );
                        })}

                        <th
                          colSpan={5}
                          className="border border-slate-800 py-1.5 px-1 text-center font-bold bg-slate-100"
                        >
                          ABSENSI
                        </th>
                      </tr>
                      <tr className="bg-slate-100">
                        {wk.dates.map((isoDate) => {
                          const hol = getHolidayInfo(isoDate, customHolidays);
                          const cls = hol
                            ? 'bg-rose-100 text-rose-900'
                            : 'bg-slate-100 text-slate-900';
                          return (
                            <React.Fragment key={`sub-${isoDate}`}>
                              <th
                                className={`border border-slate-800 py-1 px-1 text-center font-bold text-[10px] w-12 ${cls}`}
                              >
                                Datang
                              </th>
                              <th
                                className={`border border-slate-800 py-1 px-1 text-center font-bold text-[10px] w-14 ${cls}`}
                              >
                                Paraf
                              </th>
                              <th
                                className={`border border-slate-800 py-1 px-1 text-center font-bold text-[10px] w-12 ${cls}`}
                              >
                                Pulang
                              </th>
                              <th
                                className={`border border-slate-800 py-1 px-1 text-center font-bold text-[10px] w-14 ${cls}`}
                              >
                                Paraf
                              </th>
                            </React.Fragment>
                          );
                        })}
                        {(['S', 'I', 'TK', 'TL', 'MT'] as const).map((code) => (
                          <th
                            key={code}
                            className="border border-slate-800 py-1 px-1 text-center font-bold text-[10px] w-8 bg-slate-100"
                          >
                            {code}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {filteredEmployees.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4 + wk.dates.length * 4 + 5}
                            className="border border-slate-800 py-8 text-center text-slate-500"
                          >
                            Belum ada data pegawai pada filter yang dipilih.
                          </td>
                        </tr>
                      ) : (
                        filteredEmployees.map((emp, idx) => {
                          let sCount = 0;
                          let iCount = 0;
                          let tkCount = 0;
                          let tlCount = 0;
                          let mtCount = 0;

                          return (
                            <tr key={emp.id}>
                              <td className="border border-slate-800 py-2 px-2 text-center tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="border border-slate-800 py-2 px-2.5">
                                <span className="font-bold block leading-snug">
                                  {emp.nama}
                                </span>
                                <span className="text-[11px] font-mono tabular-nums text-slate-700">
                                  {emp.nip || '-'}
                                </span>
                              </td>
                              <td className="border border-slate-800 py-2 px-2 text-center">
                                {emp.golRuang || '-'}
                              </td>
                              <td className="border border-slate-800 py-2 px-2 text-center">
                                {emp.jabatan || '-'}
                              </td>

                              {wk.dates.map((isoDate) => {
                                const rec = attendanceLookup.get(`${emp.id}_${isoDate}`);
                                const hol = getHolidayInfo(isoDate, customHolidays);

                                if (rec) {
                                  if (rec.keterangan === 'Hadir') {
                                    const hasParafDatang = Boolean(
                                      rec.parafDatang && rec.parafDatang.startsWith('data:image/')
                                    );
                                    const hasParafPulang = Boolean(
                                      rec.parafPulang && rec.parafPulang.startsWith('data:image/')
                                    );
                                    return (
                                      <React.Fragment key={`${emp.id}-${isoDate}`}>
                                        <td className="border border-slate-800 py-1.5 px-1 text-center font-mono text-[11px] tabular-nums align-middle">
                                          {rec.jamDatang && rec.jamDatang !== '-'
                                            ? rec.jamDatang
                                            : ''}
                                        </td>
                                        <td className="border border-slate-800 py-1 px-1 text-center align-middle">
                                          {hasParafDatang ? (
                                            <img
                                              src={rec.parafDatang}
                                              alt="Paraf datang"
                                              className="h-9 w-14 mx-auto object-contain"
                                            />
                                          ) : null}
                                        </td>
                                        <td className="border border-slate-800 py-1.5 px-1 text-center font-mono text-[11px] tabular-nums align-middle">
                                          {rec.jamPulang && rec.jamPulang !== '-'
                                            ? rec.jamPulang
                                            : ''}
                                        </td>
                                        <td className="border border-slate-800 py-1 px-1 text-center align-middle">
                                          {hasParafPulang ? (
                                            <img
                                              src={rec.parafPulang}
                                              alt="Paraf pulang"
                                              className="h-9 w-14 mx-auto object-contain"
                                            />
                                          ) : null}
                                        </td>
                                      </React.Fragment>
                                    );
                                  }

                                  const code = getStatusShortCode(rec.keterangan);
                                  if (rec.keterangan === 'Sakit') sCount++;
                                  else if (rec.keterangan === 'Izin') iCount++;
                                  else if (rec.keterangan === 'Tanpa Keterangan') tkCount++;
                                  else if (rec.keterangan === 'Tugas Luar') tlCount++;
                                  else if (rec.keterangan === 'Meninggalkan Tugas') mtCount++;

                                  return (
                                    <React.Fragment key={`${emp.id}-${isoDate}`}>
                                      <td className="border border-slate-800 py-2 px-1 text-center font-bold text-[11px] text-amber-800 bg-amber-50/50">
                                        {code}
                                      </td>
                                      <td className="border border-slate-800 py-2 px-1 text-center text-[10px] text-amber-800 bg-amber-50/50">
                                        -
                                      </td>
                                      <td className="border border-slate-800 py-2 px-1 text-center font-bold text-[11px] text-amber-800 bg-amber-50/50">
                                        {code}
                                      </td>
                                      <td className="border border-slate-800 py-2 px-1 text-center text-[10px] text-amber-800 bg-amber-50/50">
                                        -
                                      </td>
                                    </React.Fragment>
                                  );
                                }

                                if (hol) {
                                  return (
                                    <React.Fragment key={`${emp.id}-${isoDate}`}>
                                      <td
                                        title={hol.name}
                                        className="border border-slate-800 py-2 px-1 text-center text-[10px] font-semibold bg-rose-50 text-rose-800"
                                      >
                                        L
                                      </td>
                                      <td
                                        title={hol.name}
                                        className="border border-slate-800 py-2 px-1 text-center text-[10px] font-semibold bg-rose-50 text-rose-800"
                                      >
                                        L
                                      </td>
                                      <td
                                        title={hol.name}
                                        className="border border-slate-800 py-2 px-1 text-center text-[10px] font-semibold bg-rose-50 text-rose-800"
                                      >
                                        L
                                      </td>
                                      <td
                                        title={hol.name}
                                        className="border border-slate-800 py-2 px-1 text-center text-[10px] font-semibold bg-rose-50 text-rose-800"
                                      >
                                        L
                                      </td>
                                    </React.Fragment>
                                  );
                                }

                                return (
                                  <React.Fragment key={`${emp.id}-${isoDate}`}>
                                    <td className="border border-slate-800 py-2 px-1 text-center" />
                                    <td className="border border-slate-800 py-2 px-1 text-center" />
                                    <td className="border border-slate-800 py-2 px-1 text-center" />
                                    <td className="border border-slate-800 py-2 px-1 text-center" />
                                  </React.Fragment>
                                );
                              })}

                              <td className="border border-slate-800 py-2 px-1 text-center tabular-nums font-semibold">
                                {sCount > 0 ? sCount : ''}
                              </td>
                              <td className="border border-slate-800 py-2 px-1 text-center tabular-nums font-semibold">
                                {iCount > 0 ? iCount : ''}
                              </td>
                              <td className="border border-slate-800 py-2 px-1 text-center tabular-nums font-semibold">
                                {tkCount > 0 ? tkCount : ''}
                              </td>
                              <td className="border border-slate-800 py-2 px-1 text-center tabular-nums font-semibold">
                                {tlCount > 0 ? tlCount : ''}
                              </td>
                              <td className="border border-slate-800 py-2 px-1 text-center tabular-nums font-semibold">
                                {mtCount > 0 ? mtCount : ''}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>

                  {renderFooterNotesAndSignature(wkHolidays)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="print-sheet bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm overflow-x-auto">
          <div className="min-w-[780px] print:min-w-0">
            {renderKopHeader(titleCfg.documentTitle, titleCfg.subtitle)}

            {viewMode === 'detail' ? (
              <table className="print-table w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th className="border border-slate-800 py-2 px-2.5 text-center w-10">No</th>
                    <th className="border border-slate-800 py-2 px-2.5">
                      {titleCfg.nameColumnHeader}
                    </th>
                    <th className="border border-slate-800 py-2 px-2.5">Gol/Ruang & Jabatan</th>
                    <th className="border border-slate-800 py-2 px-2.5 text-center w-24">
                      Tanggal
                    </th>
                    <th className="border border-slate-800 py-2 px-2.5 text-center w-20">
                      Jam Masuk
                    </th>
                    <th className="border border-slate-800 py-2 px-2.5 text-center w-24">
                      Paraf Datang
                    </th>
                    <th className="border border-slate-800 py-2 px-2.5 text-center w-20">
                      Jam Pulang
                    </th>
                    <th className="border border-slate-800 py-2 px-2.5 text-center w-24">
                      Paraf Pulang
                    </th>
                    <th className="border border-slate-800 py-2 px-2.5">Keterangan</th>
                    {currentUser.level === 'Admin' && onDeleteAttendance && (
                      <th className="no-print border border-slate-800 py-2 px-2 text-center w-12">
                        Hapus
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {detailRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={currentUser.level === 'Admin' && onDeleteAttendance ? 10 : 9}
                        className="border border-slate-800 py-8 text-center text-slate-500"
                      >
                        Belum ada data absensi untuk filter dan periode yang dipilih.
                      </td>
                    </tr>
                  ) : (
                    detailRows.map((row, idx) => {
                      if (row.kind === 'holiday') {
                        return (
                          <tr key={`hol-${row.date}`} className="bg-rose-50/70 text-rose-900">
                            <td className="border border-slate-800 py-2 px-2.5 text-center tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-800 py-2 px-2.5 font-semibold">
                              {row.dayName} — Hari Libur
                            </td>
                            <td className="border border-slate-800 py-2 px-2.5 text-center">-</td>
                            <td className="border border-slate-800 py-2 px-2.5 text-center font-mono text-xs tabular-nums">
                              {formatDateShortIndo(row.date)}
                            </td>
                            <td className="border border-slate-800 py-2 px-2.5 text-center font-mono text-xs font-semibold">
                              LIBUR
                            </td>
                            <td className="border border-slate-800 py-2 px-2.5 text-center text-xs">
                              -
                            </td>
                            <td className="border border-slate-800 py-2 px-2.5 text-center font-mono text-xs font-semibold">
                              LIBUR
                            </td>
                            <td className="border border-slate-800 py-2 px-2.5 text-center text-xs">
                              -
                            </td>
                            <td className="border border-slate-800 py-2 px-2.5 font-semibold">
                              {row.holiday.name}
                            </td>
                            {currentUser.level === 'Admin' && onDeleteAttendance && (
                              <td className="no-print border border-slate-800 py-1.5 px-2 text-center text-xs text-slate-400">
                                -
                              </td>
                            )}
                          </tr>
                        );
                      }

                      const rec = row.record;
                      return (
                        <tr key={rec.id} className="even:bg-slate-50/60">
                          <td className="border border-slate-800 py-2 px-2.5 text-center tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-800 py-2 px-2.5">
                            <span className="font-bold block">{rec.nama}</span>
                            <span className="text-[11px] font-mono tabular-nums text-slate-700">
                              {rec.nip || '-'}
                            </span>
                          </td>
                          <td className="border border-slate-800 py-2 px-2.5">
                            {rec.golRuang || '-'} / {rec.jabatan || '-'}
                          </td>
                          <td className="border border-slate-800 py-2 px-2.5 text-center font-mono text-xs tabular-nums">
                            {formatDateShortIndo(rec.tanggal)}
                          </td>
                          <td className="border border-slate-800 py-2 px-2.5 text-center font-mono tabular-nums">
                            {rec.jamDatang || '-'}
                          </td>
                          <td className="border border-slate-800 py-1.5 px-2 text-center">
                            {rec.parafDatang && rec.parafDatang.startsWith('data:image/') ? (
                              <img
                                src={rec.parafDatang}
                                alt={`Paraf datang ${rec.nama}`}
                                className="h-11 w-24 mx-auto object-contain"
                              />
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="border border-slate-800 py-2 px-2.5 text-center font-mono tabular-nums">
                            {rec.jamPulang || '-'}
                          </td>
                          <td className="border border-slate-800 py-1.5 px-2 text-center">
                            {rec.parafPulang && rec.parafPulang.startsWith('data:image/') ? (
                              <img
                                src={rec.parafPulang}
                                alt={`Paraf pulang ${rec.nama}`}
                                className="h-11 w-24 mx-auto object-contain"
                              />
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="border border-slate-800 py-2 px-2.5">
                            <span className="font-medium">{rec.keterangan}</span>
                            {rec.catatan ? (
                              <span className="block text-[11px] text-slate-600">
                                {rec.catatan}
                              </span>
                            ) : null}
                          </td>
                          {currentUser.level === 'Admin' && onDeleteAttendance && (
                            <td className="no-print border border-slate-800 py-1.5 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => onDeleteAttendance(rec.id)}
                                title="Hapus baris absensi"
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            ) : (
              <table className="print-table w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th className="border border-slate-800 py-2 px-2 text-center w-10">No</th>
                    <th className="border border-slate-800 py-2 px-2.5">
                      {titleCfg.nameColumnHeader}
                    </th>
                    <th className="border border-slate-800 py-2 px-2.5">Gol/Ruang & Jabatan</th>
                    <th className="border border-slate-800 py-2 px-2 text-center w-22">
                      Jam Masuk
                    </th>
                    <th className="border border-slate-800 py-2 px-2 text-center w-22">
                      Jam Pulang
                    </th>
                    <th className="border border-slate-800 py-2 px-1.5 text-center w-12">Hadir</th>
                    <th className="border border-slate-800 py-2 px-1.5 text-center w-10">S</th>
                    <th className="border border-slate-800 py-2 px-1.5 text-center w-10">I</th>
                    <th className="border border-slate-800 py-2 px-1.5 text-center w-10">TK</th>
                    <th className="border border-slate-800 py-2 px-1.5 text-center w-10">TL</th>
                    <th className="border border-slate-800 py-2 px-1.5 text-center w-10">MT</th>
                  </tr>
                </thead>
                <tbody>
                  {summaryRows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="border border-slate-800 py-8 text-center text-slate-500">
                        Tidak ada pegawai pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    summaryRows.map((row, idx) => (
                      <tr key={row.employee.id} className="even:bg-slate-50/60">
                        <td className="border border-slate-800 py-2 px-2 text-center tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-800 py-2 px-2.5">
                          <span className="font-bold block">{row.employee.nama}</span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-700">
                            {row.employee.nip || '-'}
                          </span>
                        </td>
                        <td className="border border-slate-800 py-2 px-2.5">
                          {row.employee.golRuang || '-'} / {row.employee.jabatan || '-'}
                        </td>
                        <td className="border border-slate-800 py-2 px-2 text-center font-mono tabular-nums">
                          {row.lastJamDatang}
                        </td>
                        <td className="border border-slate-800 py-2 px-2 text-center font-mono tabular-nums">
                          {row.lastJamPulang}
                        </td>
                        <td className="border border-slate-800 py-2 px-1.5 text-center tabular-nums font-semibold">
                          {row.hadir}
                        </td>
                        <td className="border border-slate-800 py-2 px-1.5 text-center tabular-nums">
                          {row.sakit > 0 ? row.sakit : ''}
                        </td>
                        <td className="border border-slate-800 py-2 px-1.5 text-center tabular-nums">
                          {row.izin > 0 ? row.izin : ''}
                        </td>
                        <td className="border border-slate-800 py-2 px-1.5 text-center tabular-nums">
                          {row.tanpaKeterangan > 0 ? row.tanpaKeterangan : ''}
                        </td>
                        <td className="border border-slate-800 py-2 px-1.5 text-center tabular-nums">
                          {row.tugasLuar > 0 ? row.tugasLuar : ''}
                        </td>
                        <td className="border border-slate-800 py-2 px-1.5 text-center tabular-nums">
                          {row.meninggalkanTugas > 0 ? row.meninggalkanTugas : ''}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {renderFooterNotesAndSignature(periodStats.specialHolidays)}
          </div>
        </section>
      )}
    </div>
  );
};
