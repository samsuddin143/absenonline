import React from 'react';
import {
  CalendarCheck2,
  CalendarOff,
  ClipboardList,
  FileSpreadsheet,
  Megaphone,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  getDatesInMonth,
  getDayNameIndo,
  getHolidayInfo,
  getPeriodCalendarStats,
} from '../data/holidays';
import { Announcement, AttendanceRecord, Employee, KopSettings } from '../types';
import { formatDateIndo, formatDateTimeIndo, getTodayIso } from '../utils/formatters';

interface DashboardHomeProps {
  currentUser: Employee;
  employees: Employee[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  settings: KopSettings;
  onNavigate: (tab: string) => void;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  currentUser,
  employees,
  attendance,
  announcements,
  settings,
  onNavigate,
}) => {
  const todayIso = getTodayIso();
  const currentMonthPrefix = todayIso.slice(0, 7); // YYYY-MM
  const nowDate = new Date();
  const todayHoliday = getHolidayInfo(todayIso, settings.customHolidays || []);
  const monthDates = getDatesInMonth(nowDate.getFullYear(), nowDate.getMonth());
  const monthCalendarStats = getPeriodCalendarStats(monthDates, settings.customHolidays || []);

  const myTodayRecord = attendance.find(
    (a) => a.employeeId === currentUser.id && a.tanggal === todayIso
  );

  const myMonthRecords = attendance.filter(
    (a) => a.employeeId === currentUser.id && a.tanggal.startsWith(currentMonthPrefix)
  );

  const countStatus = (list: AttendanceRecord[], status: string) =>
    list.filter((r) => r.keterangan === status).length;

  const visibleAnnouncements = announcements.filter((ann) => {
    if (currentUser.level === 'Admin' || currentUser.level === 'Kepsek') return true;
    if (ann.targetType === 'semua') return true;
    return ann.targetEmployeeIds.includes(currentUser.id);
  });

  // School-wide stats for Admin & Kepsek
  const nonAdminEmployees = employees.filter((e) => e.level !== 'Admin');
  const kepsekGuruCount = employees.filter((e) => e.level === 'Kepsek' || e.level === 'Guru').length;
  const tasCount = employees.filter((e) => e.level === 'TAS').length;
  const todayRecords = attendance.filter((a) => a.tanggal === todayIso);
  const todayPresent = todayRecords.filter((a) => a.keterangan === 'Hadir').length;
  const todayAbsent = todayRecords.filter((a) => a.keterangan !== 'Hadir').length;
  const notRecordedYet = Math.max(0, nonAdminEmployees.length - todayRecords.length);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="bg-white border border-sky-200 rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-sky-700">
              {getDayNameIndo(todayIso)}, {formatDateIndo(todayIso)} · {settings.namaSekolah}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Selamat Datang, {currentUser.nama}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
              <span>{currentUser.level}</span>
              <span aria-hidden="true">·</span>
              <span>{currentUser.jabatan}</span>
              {currentUser.nip && currentUser.nip !== '-' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">NIP {currentUser.nip}</span>
                </>
              )}
              {currentUser.golRuang && currentUser.golRuang !== '-' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{currentUser.golRuang}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {currentUser.level !== 'Admin' && (
              <button
                type="button"
                onClick={() => onNavigate('absensi')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <CalendarCheck2 className="w-4 h-4" />
                Isi Absensi Hari Ini
              </button>
            )}
            {(currentUser.level === 'Admin' || currentUser.level === 'Kepsek') && (
              <button
                type="button"
                onClick={() => onNavigate('rekapan')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Lihat & Cetak Rekapan
              </button>
            )}
          </div>
        </div>

        {/* Holiday Info Strip */}
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
            todayHoliday
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-sky-50/70 border-sky-100 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <CalendarOff className="w-4 h-4 shrink-0" />
            {todayHoliday ? (
              <span className="font-semibold">Hari Ini Libur: {todayHoliday.name}</span>
            ) : (
              <span>
                Hari Kerja Sekolah · Hari Kerja Efektif Bulan Ini:{' '}
                <strong>{monthCalendarStats.workingDays} hari</strong> (Sabtu & Minggu libur)
              </span>
            )}
          </div>
          {monthCalendarStats.specialHolidays.length > 0 && (
            <span className="font-medium">
              Libur Nasional Bulan Ini:{' '}
              {monthCalendarStats.specialHolidays
                .map((h) => `${formatDateIndo(h.date)} (${h.name})`)
                .join(' · ')}
            </span>
          )}
        </div>
      </section>

      {/* Admin / Kepsek School-Wide Overview */}
      {(currentUser.level === 'Admin' || currentUser.level === 'Kepsek') && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Total Pegawai Aktif</span>
              <Users className="w-4 h-4 text-sky-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {nonAdminEmployees.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {kepsekGuruCount} Kepsek & Guru · {tasCount} TAS
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Hadir Hari Ini</span>
              <UserCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">{todayPresent}</p>
            <p className="mt-1 text-xs text-slate-500">
              Jam standar masuk {settings.jamMasukStandar || '07:30'}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Izin / Sakit / Tugas Luar</span>
              <UserX className="w-4 h-4 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">{todayAbsent}</p>
            <p className="mt-1 text-xs text-slate-500">Tercatat berhalangan hari ini</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Belum Mengisi Absen</span>
              <ClipboardList className="w-4 h-4 text-sky-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{notRecordedYet}</p>
            <p className="mt-1 text-xs text-slate-500">Pegawai belum tercatat hari ini</p>
          </div>
        </section>
      )}

      {/* Personal Attendance Summary (Guru, TAS, Kepsek) */}
      {currentUser.level !== 'Admin' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Status Absensi Hari Ini</h3>
              <span className="text-xs text-slate-500 tabular-nums">{formatDateIndo(todayIso)}</span>
            </div>

            {myTodayRecord ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">Keterangan</span>
                  <span className="text-sm font-bold text-sky-800">{myTodayRecord.keterangan}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="text-xs text-slate-500">Jam Datang</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                      {myTodayRecord.jamDatang || '-'}
                    </p>
                    {myTodayRecord.parafDatang && myTodayRecord.parafDatang.startsWith('data:image/') && (
                      <div className="pt-1 border-t border-slate-200/80">
                        <p className="text-[10px] text-slate-500 mb-0.5">Paraf Datang</p>
                        <img
                          src={myTodayRecord.parafDatang}
                          alt="Paraf Datang"
                          className="h-9 max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="text-xs text-slate-500">Jam Pulang</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                      {myTodayRecord.jamPulang && myTodayRecord.jamPulang !== '-'
                        ? myTodayRecord.jamPulang
                        : 'Belum diisi'}
                    </p>
                    {myTodayRecord.parafPulang && myTodayRecord.parafPulang.startsWith('data:image/') && (
                      <div className="pt-1 border-t border-slate-200/80">
                        <p className="text-[10px] text-slate-500 mb-0.5">Paraf Pulang</p>
                        <img
                          src={myTodayRecord.parafPulang}
                          alt="Paraf Pulang"
                          className="h-9 max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <p className="text-sm font-semibold text-amber-900">
                  Anda belum mengisi absensi hari ini.
                </p>
                <p className="text-xs text-amber-800">
                  Klik tombol "Isi Absensi Hari Ini" untuk mencatat kehadiran datang maupun pulang.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Informasi Absensi Bulan Ini</h3>
              <button
                type="button"
                onClick={() => onNavigate('rekapan')}
                className="text-xs font-semibold text-sky-700 hover:text-sky-900"
              >
                Lihat Rekapan Lengkap
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Hadir', value: countStatus(myMonthRecords, 'Hadir'), cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                { label: 'Sakit', value: countStatus(myMonthRecords, 'Sakit'), cls: 'text-amber-700 bg-amber-50 border-amber-200' },
                { label: 'Izin', value: countStatus(myMonthRecords, 'Izin'), cls: 'text-sky-700 bg-sky-50 border-sky-200' },
                { label: 'Tugas Luar', value: countStatus(myMonthRecords, 'Tugas Luar'), cls: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
                { label: 'Meninggalkan Tugas', value: countStatus(myMonthRecords, 'Meninggalkan Tugas'), cls: 'text-orange-700 bg-orange-50 border-orange-200' },
                { label: 'Tanpa Keterangan', value: countStatus(myMonthRecords, 'Tanpa Keterangan'), cls: 'text-rose-700 bg-rose-50 border-rose-200' },
              ].map((stat) => (
                <div key={stat.label} className={`rounded-xl border p-3.5 ${stat.cls}`}>
                  <p className="text-xs font-medium opacity-90">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Admin & Kepsek Live Attendance Feed Today */}
      {(currentUser.level === 'Admin' || currentUser.level === 'Kepsek') && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Aktivitas Absensi Hari Ini (Real-Time)
              </h3>
              <p className="text-xs text-slate-500">
                Menampilkan data terbaru yang masuk dari seluruh perangkat pegawai
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rekapan')}
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
            >
              Buka Rekapan Bulanan
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-sky-50/70 text-slate-700 border-b border-slate-200 text-xs">
                  <th className="py-2.5 px-4 font-semibold">No</th>
                  <th className="py-2.5 px-4 font-semibold">Nama Pegawai</th>
                  <th className="py-2.5 px-4 font-semibold">Jabatan</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Jam Masuk</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Paraf Datang</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Jam Pulang</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Paraf Pulang</th>
                  <th className="py-2.5 px-4 font-semibold">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todayRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                      Belum ada pegawai yang mengisi absensi hari ini.
                    </td>
                  </tr>
                ) : (
                  todayRecords.map((rec, i) => (
                    <tr key={rec.id} className="hover:bg-sky-50/40">
                      <td className="py-2.5 px-4 tabular-nums text-slate-500">{i + 1}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{rec.nama}</td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {rec.level} · {rec.jabatan}
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-800">
                        {rec.jamDatang || '-'}
                      </td>
                      <td className="py-2 px-3 text-center">
                        {rec.parafDatang && rec.parafDatang.startsWith('data:image/') ? (
                          <img
                            src={rec.parafDatang}
                            alt={`Paraf datang ${rec.nama}`}
                            className="h-11 w-24 mx-auto object-contain"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-center font-mono tabular-nums text-slate-800">
                        {rec.jamPulang || '-'}
                      </td>
                      <td className="py-2 px-3 text-center">
                        {rec.parafPulang && rec.parafPulang.startsWith('data:image/') ? (
                          <img
                            src={rec.parafPulang}
                            alt={`Paraf pulang ${rec.nama}`}
                            className="h-11 w-24 mx-auto object-contain"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-800">{rec.keterangan}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Pengumuman Section (from Admin or Kepsek) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">Pengumuman Sekolah</h3>
          </div>
          {(currentUser.level === 'Admin' || currentUser.level === 'Kepsek') && (
            <button
              type="button"
              onClick={() => onNavigate('pengumuman')}
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
            >
              Kelola Pengumuman
            </button>
          )}
        </div>

        {visibleAnnouncements.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            Belum ada pengumuman dari Admin atau Kepala Sekolah.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleAnnouncements.map((ann) => (
              <article key={ann.id} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">{ann.judul}</h4>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {formatDateTimeIndo(ann.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {ann.isi}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
                  <span>Dari: {ann.authorName} ({ann.authorLevel})</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Untuk:{' '}
                    {ann.targetType === 'semua'
                      ? 'Semua Guru & TAS'
                      : ann.targetNames.join(', ') || 'Pegawai Tertentu'}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
