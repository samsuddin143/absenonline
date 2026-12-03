export type RoleLevel = 'Admin' | 'Kepsek' | 'Guru' | 'TAS';

export type AttendanceStatus =
  | 'Hadir'
  | 'Sakit'
  | 'Izin'
  | 'Tanpa Keterangan'
  | 'Tugas Luar'
  | 'Meninggalkan Tugas';

export type ReportFilter = 'semua' | 'kepsek_guru' | 'tas' | 'perorang';

export type ReportViewMode = 'matriks' | 'detail' | 'ringkasan';

export type PdfPaperSize = 'f4' | 'a4';

export interface Employee {
  id: string;
  nama: string;
  nip: string;
  golRuang: string;
  jabatan: string;
  level: RoleLevel;
  username: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  nama: string;
  nip: string;
  golRuang: string;
  jabatan: string;
  level: RoleLevel;
  tanggal: string; // YYYY-MM-DD
  jamDatang: string; // HH:mm or '-'
  jamPulang: string; // HH:mm or '-'
  parafDatang?: string; // PNG data URL
  parafPulang?: string; // PNG data URL
  keterangan: AttendanceStatus;
  catatan?: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  judul: string;
  isi: string;
  targetType: 'semua' | 'tertentu';
  targetEmployeeIds: string[];
  targetNames: string[];
  authorName: string;
  authorLevel: RoleLevel;
  createdAt: string;
}

export interface CustomHoliday {
  date: string; // YYYY-MM-DD
  name: string;
}

export interface HolidayItem {
  date: string; // YYYY-MM-DD
  name: string;
  type: 'weekend' | 'national' | 'custom';
}

export interface KopSettings {
  pemerintah: string;
  dinas: string;
  namaSekolah: string;
  alamat: string;
  kontak: string;
  logoKiriUrl: string;
  logoKananUrl: string;
  kotaTtd: string;
  jabatanTtd: string;
  namaKepsek: string;
  nipKepsek: string;
  jamMasukStandar: string;
  jamPulangStandar: string;
  tanggalTtdMode?: 'otomatis' | 'manual';
  tanggalTtdManual?: string;
  customHolidays?: CustomHoliday[];
}

export interface AppDatabase {
  employees: Employee[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  settings: KopSettings;
  lastUpdated: string;
}

export interface AuthSession {
  employee: Employee;
  loginType: 'admin' | 'pegawai';
  loggedInAt: string;
}
