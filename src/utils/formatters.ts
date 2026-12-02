import { WeekRange } from '../data/holidays';
import { MONTHS_ID } from '../data/seed';
import { Employee, ReportFilter } from '../types';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resolveSignatureDate(
  mode?: 'otomatis' | 'manual',
  manualDate?: string
): string {
  if (mode === 'manual' && manualDate && manualDate.trim()) {
    return manualDate.trim();
  }
  return getTodayIso();
}

export function getCurrentTimeHHmm(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatDateIndo(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthName = MONTHS_ID[monthIdx] || parts[1];
  return `${day} ${monthName} ${year}`;
}

export function formatDateShortIndo(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeIndo(isoTimestamp: string): string {
  if (!isoTimestamp) return '-';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  const day = d.getDate();
  const month = MONTHS_ID[d.getMonth()];
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

export interface ReportTitleConfig {
  documentTitle: string;
  tableName: string;
  nameColumnHeader: string;
  subtitle: string;
  fileSlug: string;
  periodSlug: string;
}

export function getReportTitleConfig(
  filter: ReportFilter,
  selectedEmployee: Employee | undefined,
  monthIndex: number, // 0-11
  year: number,
  specificDate?: string,
  weekRange?: WeekRange
): ReportTitleConfig {
  const monthLabelUpper = `${(MONTHS_ID[monthIndex] || '').toUpperCase()} ${year}`;
  const periodLabel = specificDate
    ? `TANGGAL: ${formatDateIndo(specificDate).toUpperCase()}`
    : weekRange
      ? `BULAN: ${monthLabelUpper} (${weekRange.label.toUpperCase()})`
      : `BULAN: ${monthLabelUpper}`;

  const periodSlug = specificDate
    ? specificDate
    : weekRange
      ? `Pekan_${weekRange.weekNumber}_${MONTHS_ID[monthIndex]}_${year}`
      : `${MONTHS_ID[monthIndex]}_${year}`;

  if (filter === 'kepsek_guru') {
    return {
      documentTitle: 'DAFTAR HADIR KEPALA SEKOLAH DAN GURU',
      tableName: 'Daftar Hadir Kepala Sekolah dan Guru',
      nameColumnHeader: 'NAMA KEPSEK & GURU',
      subtitle: periodLabel,
      fileSlug: 'Kepsek_dan_Guru',
      periodSlug,
    };
  }

  if (filter === 'tas') {
    return {
      documentTitle: 'DAFTAR HADIR TENAGA ADMINISTRASI SEKOLAH',
      tableName: 'Daftar Hadir Tenaga Administrasi Sekolah (TAS)',
      nameColumnHeader: 'NAMA TAS',
      subtitle: periodLabel,
      fileSlug: 'Tenaga_Administrasi_Sekolah',
      periodSlug,
    };
  }

  if (filter === 'perorang') {
    const nama = selectedEmployee ? selectedEmployee.nama : 'Perorangan';
    return {
      documentTitle: `DAFTAR HADIR PEGAWAI — ${nama}`,
      tableName: `Daftar Hadir ${selectedEmployee?.nama || 'Perorangan'}`,
      nameColumnHeader: 'NAMA PEGAWAI',
      subtitle: periodLabel,
      fileSlug: (selectedEmployee?.nama || 'Perorang').replace(/[^a-zA-Z0-9]+/g, '_'),
      periodSlug,
    };
  }

  return {
    documentTitle: 'DAFTAR HADIR GURU DAN TENAGA ADMINISTRASI SEKOLAH',
    tableName: 'Daftar Hadir Guru dan Tenaga Administrasi Sekolah',
    nameColumnHeader: 'NAMA GURU & TAS',
    subtitle: periodLabel,
    fileSlug: 'Seluruh_Pegawai',
    periodSlug,
  };
}
