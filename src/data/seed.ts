import { AppDatabase, AttendanceStatus, KopSettings } from '../types';

export const DEFAULT_LOGO_BANGKEP =
  'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhFc0eRHgACpSpuMVErlm0oc-Yd-M-CyWDjhlNQ44RfPm7-UdWezYgi0p9G-bGzCXzRTLYs0L5hf7Vft2vB7yXRkadLB4YKOe8nsWDSU1PYTCTPg39Dfc2mY80pY4VOj_De3aPJs4rm-iaMj1I5mZENy4h0-sqLF83yF_0SEpYR6il7pg-8vFidNddbA-pk/s1280/Photoroom-20240826_085226.png';

export const DEFAULT_LOGO_SMP =
  'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgPzTfMuDmHP-NHFDU0Ah78JcdafQBGONXB0_iyY4DkeYjxRkEW0ngLbMlUA1nxG28KfOuYpp_PE-tbIxdLN8JfRLNJg5tb77XYC66zXcpDAk1CRU3wh07xR0WLsLjIrVpr_k8vHqtMmZ9SX9lRxDprsd1hK9xNi4R10ytPdzZ6tY9q_knhZHlSn6ZrbkdK/s1170/Photoroom-20240826_085310.png';

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'Hadir',
  'Sakit',
  'Izin',
  'Tanpa Keterangan',
  'Tugas Luar',
  'Meninggalkan Tugas',
];

export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const DEFAULT_KOP_SETTINGS: KopSettings = {
  pemerintah: 'PEMERINTAH KABUPATEN BANGGAI KEPULAUAN',
  dinas: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
  namaSekolah: 'SMP NEGERI 1 TINANGKUNG',
  alamat: 'Jl. Pendidikan No. 12, Salakan, Kec. Tinangkung, Kab. Banggai Kepulauan, Sulawesi Tengah 94885',
  kontak: 'Email: info@smpn1tinangkung.sch.id · Laman: smpn1tinangkung.sch.id',
  logoKiriUrl: DEFAULT_LOGO_BANGKEP,
  logoKananUrl: DEFAULT_LOGO_SMP,
  kotaTtd: 'Salakan',
  jabatanTtd: 'Kepala Sekolah',
  namaKepsek: 'H. Samsuddin, S.Pd., M.Pd',
  nipKepsek: '19700412 199802 1 001',
  jamMasukStandar: '07:30',
  jamPulangStandar: '14:00',
  tanggalTtdMode: 'otomatis',
  tanggalTtdManual: '',
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayIso(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSeedDatabase(): AppDatabase {
  const today = getTodayIso();
  const yesterday = getYesterdayIso();
  const nowIso = new Date().toISOString();

  const employees = [
    {
      id: 'emp-admin-1',
      nama: 'Administrator Sekolah',
      nip: '-',
      golRuang: '-',
      jabatan: 'Operator & Admin Sistem',
      level: 'Admin' as const,
      username: 'admin',
      createdAt: nowIso,
    },
    {
      id: 'emp-kepsek-1',
      nama: 'H. Samsuddin, S.Pd., M.Pd',
      nip: '19700412 199802 1 001',
      golRuang: 'Pembina Tk. I / IV.b',
      jabatan: 'Kepala Sekolah',
      level: 'Kepsek' as const,
      username: '197004121998021001',
      createdAt: nowIso,
    },
    {
      id: 'emp-guru-1',
      nama: 'Nurhayati Latjuba, S.Pd',
      nip: '19820615 200903 2 004',
      golRuang: 'Penata Tk. I / III.d',
      jabatan: 'Guru Matematika',
      level: 'Guru' as const,
      username: '198206152009032004',
      createdAt: nowIso,
    },
    {
      id: 'emp-guru-2',
      nama: 'Moh. Rizaldy, S.Pd., Gr',
      nip: '19910321 202221 1 008',
      golRuang: 'Ahli Pertama / IX',
      jabatan: 'Guru Bahasa Indonesia',
      level: 'Guru' as const,
      username: '199103212022211008',
      createdAt: nowIso,
    },
    {
      id: 'emp-guru-3',
      nama: 'Sri Wahyuni Mbau, S.Pd',
      nip: '19871108 201402 2 002',
      golRuang: 'Penata / III.c',
      jabatan: 'Guru IPA Terpadu',
      level: 'Guru' as const,
      username: '198711082014022002',
      createdAt: nowIso,
    },
    {
      id: 'emp-tas-1',
      nama: 'Ardiansyah Pateda, S.AP',
      nip: '19890417 201503 1 003',
      golRuang: 'Penata Muda Tk. I / III.b',
      jabatan: 'Kepala Urusan Tata Usaha',
      level: 'TAS' as const,
      username: '198904172015031003',
      createdAt: nowIso,
    },
    {
      id: 'emp-tas-2',
      nama: 'Fitriani Muid, A.Md',
      nip: '19940825 202321 2 011',
      golRuang: 'Terampil / VII',
      jabatan: 'Staf Administrasi & Kesiswaan',
      level: 'TAS' as const,
      username: '199408252023212011',
      createdAt: nowIso,
    },
  ];

  const attendance = [
    {
      id: `att-emp-kepsek-1-${today}`,
      employeeId: 'emp-kepsek-1',
      nama: 'H. Samsuddin, S.Pd., M.Pd',
      nip: '19700412 199802 1 001',
      golRuang: 'Pembina Tk. I / IV.b',
      jabatan: 'Kepala Sekolah',
      level: 'Kepsek' as const,
      tanggal: today,
      jamDatang: '07:08',
      jamPulang: '14:15',
      keterangan: 'Hadir' as const,
      updatedBy: 'H. Samsuddin, S.Pd., M.Pd',
      updatedAt: nowIso,
    },
    {
      id: `att-emp-guru-1-${today}`,
      employeeId: 'emp-guru-1',
      nama: 'Nurhayati Latjuba, S.Pd',
      nip: '19820615 200903 2 004',
      golRuang: 'Penata Tk. I / III.d',
      jabatan: 'Guru Matematika',
      level: 'Guru' as const,
      tanggal: today,
      jamDatang: '07:14',
      jamPulang: '14:05',
      keterangan: 'Hadir' as const,
      updatedBy: 'Nurhayati Latjuba, S.Pd',
      updatedAt: nowIso,
    },
    {
      id: `att-emp-guru-2-${today}`,
      employeeId: 'emp-guru-2',
      nama: 'Moh. Rizaldy, S.Pd., Gr',
      nip: '19910321 202221 1 008',
      golRuang: 'Ahli Pertama / IX',
      jabatan: 'Guru Bahasa Indonesia',
      level: 'Guru' as const,
      tanggal: today,
      jamDatang: '-',
      jamPulang: '-',
      keterangan: 'Tugas Luar' as const,
      catatan: 'Mengikuti MGMP Bahasa Indonesia di Dinas Pendidikan',
      updatedBy: 'H. Samsuddin, S.Pd., M.Pd',
      updatedAt: nowIso,
    },
    {
      id: `att-emp-tas-1-${today}`,
      employeeId: 'emp-tas-1',
      nama: 'Ardiansyah Pateda, S.AP',
      nip: '19890417 201503 1 003',
      golRuang: 'Penata Muda Tk. I / III.b',
      jabatan: 'Kepala Urusan Tata Usaha',
      level: 'TAS' as const,
      tanggal: today,
      jamDatang: '07:05',
      jamPulang: '14:20',
      keterangan: 'Hadir' as const,
      updatedBy: 'Ardiansyah Pateda, S.AP',
      updatedAt: nowIso,
    },
    {
      id: `att-emp-guru-1-${yesterday}`,
      employeeId: 'emp-guru-1',
      nama: 'Nurhayati Latjuba, S.Pd',
      nip: '19820615 200903 2 004',
      golRuang: 'Penata Tk. I / III.d',
      jabatan: 'Guru Matematika',
      level: 'Guru' as const,
      tanggal: yesterday,
      jamDatang: '07:19',
      jamPulang: '14:02',
      keterangan: 'Hadir' as const,
      updatedBy: 'Nurhayati Latjuba, S.Pd',
      updatedAt: nowIso,
    },
    {
      id: `att-emp-tas-2-${yesterday}`,
      employeeId: 'emp-tas-2',
      nama: 'Fitriani Muid, A.Md',
      nip: '19940825 202321 2 011',
      golRuang: 'Terampil / VII',
      jabatan: 'Staf Administrasi & Kesiswaan',
      level: 'TAS' as const,
      tanggal: yesterday,
      jamDatang: '07:12',
      jamPulang: '14:10',
      keterangan: 'Hadir' as const,
      updatedBy: 'Fitriani Muid, A.Md',
      updatedAt: nowIso,
    },
  ];

  const announcements = [
    {
      id: 'ann-1',
      judul: 'Ketepatan Pengisian Absensi Datang & Pulang',
      isi: 'Diharapkan kepada seluruh Bapak/Ibu Guru dan Tenaga Administrasi Sekolah untuk melakukan absensi datang sebelum pukul 07.30 WITA dan absensi pulang setelah jam dinas berakhir. Jika bertugas di luar sekolah, mohon melapor agar dicatat sebagai Tugas Luar.',
      targetType: 'semua' as const,
      targetEmployeeIds: [],
      targetNames: [],
      authorName: 'H. Samsuddin, S.Pd., M.Pd',
      authorLevel: 'Kepsek' as const,
      createdAt: nowIso,
    },
    {
      id: 'ann-2',
      judul: 'Rapat Koordinasi Penyusunan Jadwal Semester Genap',
      isi: 'Kepada seluruh Guru mata pelajaran dan staf Tata Usaha dimohon hadir di Ruang Guru pukul 13.00 WITA untuk finalisasi perangkat ajar dan administrasi sekolah.',
      targetType: 'semua' as const,
      targetEmployeeIds: [],
      targetNames: [],
      authorName: 'Administrator Sekolah',
      authorLevel: 'Admin' as const,
      createdAt: nowIso,
    },
  ];

  return {
    employees,
    attendance,
    announcements,
    settings: DEFAULT_KOP_SETTINGS,
    lastUpdated: nowIso,
  };
}
