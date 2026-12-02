import { MONTHS_ID } from './seed';
import { CustomHoliday, HolidayItem } from '../types';

export const NATIONAL_HOLIDAYS_BY_DATE: Record<string, string> = {
  // 2025
  '2025-01-01': 'Tahun Baru 2025 Masehi',
  '2025-01-27': 'Isra Mikraj Nabi Muhammad SAW',
  '2025-01-29': 'Tahun Baru Imlek 2576 Kongzili',
  '2025-03-29': 'Hari Suci Nyepi (Tahun Baru Saka 1947)',
  '2025-03-31': 'Hari Raya Idulfitri 1446 Hijriah',
  '2025-04-01': 'Hari Raya Idulfitri 1446 Hijriah',
  '2025-04-18': 'Wafat Yesus Kristus',
  '2025-04-20': 'Kebangkitan Yesus Kristus (Paskah)',
  '2025-05-01': 'Hari Buruh Internasional',
  '2025-05-12': 'Hari Raya Waisak 2569 BE',
  '2025-05-29': 'Kenaikan Yesus Kristus',
  '2025-06-01': 'Hari Lahir Pancasila',
  '2025-06-06': 'Hari Raya Iduladha 1446 Hijriah',
  '2025-06-27': '1 Muharam Tahun Baru Islam 1447 Hijriah',
  '2025-08-17': 'Hari Kemerdekaan Republik Indonesia',
  '2025-09-05': 'Maulid Nabi Muhammad SAW',
  '2025-12-25': 'Hari Raya Natal',

  // 2026
  '2026-01-01': 'Tahun Baru 2026 Masehi',
  '2026-01-16': 'Isra Mikraj Nabi Muhammad SAW',
  '2026-02-17': 'Tahun Baru Imlek 2577 Kongzili',
  '2026-03-19': 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
  '2026-03-21': 'Hari Raya Idulfitri 1447 Hijriah',
  '2026-03-22': 'Hari Raya Idulfitri 1447 Hijriah',
  '2026-04-03': 'Wafat Yesus Kristus',
  '2026-04-05': 'Kebangkitan Yesus Kristus (Paskah)',
  '2026-05-01': 'Hari Buruh Internasional',
  '2026-05-14': 'Kenaikan Yesus Kristus',
  '2026-05-27': 'Hari Raya Iduladha 1447 Hijriah',
  '2026-05-31': 'Hari Raya Waisak 2570 BE',
  '2026-06-01': 'Hari Lahir Pancasila',
  '2026-06-16': '1 Muharam Tahun Baru Islam 1448 Hijriah',
  '2026-08-17': 'Hari Kemerdekaan Republik Indonesia',
  '2026-08-25': 'Maulid Nabi Muhammad SAW',
  '2026-12-25': 'Hari Raya Natal',

  // 2027
  '2027-01-01': 'Tahun Baru 2027 Masehi',
  '2027-01-05': 'Isra Mikraj Nabi Muhammad SAW',
  '2027-02-06': 'Tahun Baru Imlek 2578 Kongzili',
  '2027-03-10': 'Hari Raya Idulfitri 1448 Hijriah',
  '2027-03-11': 'Hari Raya Idulfitri 1448 Hijriah',
  '2027-03-26': 'Wafat Yesus Kristus',
  '2027-03-28': 'Kebangkitan Yesus Kristus (Paskah)',
  '2027-04-08': 'Hari Suci Nyepi (Tahun Baru Saka 1949)',
  '2027-05-01': 'Hari Buruh Internasional',
  '2027-05-06': 'Kenaikan Yesus Kristus',
  '2027-05-17': 'Hari Raya Iduladha 1448 Hijriah',
  '2027-05-20': 'Hari Raya Waisak 2571 BE',
  '2027-06-01': 'Hari Lahir Pancasila',
  '2027-06-06': '1 Muharam Tahun Baru Islam 1449 Hijriah',
  '2027-08-15': 'Maulid Nabi Muhammad SAW',
  '2027-08-17': 'Hari Kemerdekaan Republik Indonesia',
  '2027-12-25': 'Hari Raya Natal',
};

const FIXED_ANNUAL_HOLIDAYS: Record<string, string> = {
  '01-01': 'Tahun Baru Masehi',
  '05-01': 'Hari Buruh Internasional',
  '06-01': 'Hari Lahir Pancasila',
  '08-17': 'Hari Kemerdekaan Republik Indonesia',
  '12-25': 'Hari Raya Natal',
};

export function parseIsoDateLocal(isoDate: string): Date | null {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return null;
  return new Date(y, m, d);
}

export function formatIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayNameIndo(isoDate: string): string {
  const d = parseIsoDateLocal(isoDate);
  if (!d) return '';
  const names = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return names[d.getDay()] || '';
}

export function isWeekendDate(isoDate: string): boolean {
  const d = parseIsoDateLocal(isoDate);
  if (!d) return false;
  const day = d.getDay();
  return day === 0 || day === 6; // 0 = Minggu, 6 = Sabtu
}

export function getHolidayInfo(
  isoDate: string,
  customHolidays: CustomHoliday[] = []
): HolidayItem | null {
  if (!isoDate) return null;

  const custom = customHolidays.find((h) => h.date === isoDate);
  if (custom) {
    return {
      date: isoDate,
      name: custom.name,
      type: 'custom',
    };
  }

  const exactNational = NATIONAL_HOLIDAYS_BY_DATE[isoDate];
  if (exactNational) {
    return {
      date: isoDate,
      name: exactNational,
      type: 'national',
    };
  }

  const mmdd = isoDate.slice(5);
  const fixedNational = FIXED_ANNUAL_HOLIDAYS[mmdd];
  if (fixedNational) {
    return {
      date: isoDate,
      name: fixedNational,
      type: 'national',
    };
  }

  const d = parseIsoDateLocal(isoDate);
  if (d) {
    const day = d.getDay();
    if (day === 6) {
      return {
        date: isoDate,
        name: 'Libur Akhir Pekan (Sabtu)',
        type: 'weekend',
      };
    }
    if (day === 0) {
      return {
        date: isoDate,
        name: 'Libur Akhir Pekan (Minggu)',
        type: 'weekend',
      };
    }
  }

  return null;
}

export interface WeekRange {
  weekNumber: number;
  label: string;
  shortRange: string;
  dayRangeLabel: string; // e.g. "1-7"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  dates: string[];
}

export function getWeeksInMonth(year: number, monthIndex: number): WeekRange[] {
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const weeks: WeekRange[] = [];
  const shortMonth = (MONTHS_ID[monthIndex] || '').slice(0, 3);

  const chunks: [number, number][] = [
    [1, Math.min(7, totalDays)],
    [8, Math.min(14, totalDays)],
    [15, Math.min(21, totalDays)],
    [22, Math.min(28, totalDays)],
  ];
  if (totalDays > 28) {
    chunks.push([29, totalDays]);
  }

  chunks.forEach(([startDay, endDay], idx) => {
    if (startDay > totalDays) return;
    const dates: string[] = [];
    for (let d = startDay; d <= endDay; d++) {
      dates.push(formatIsoDateLocal(new Date(year, monthIndex, d)));
    }
    const dayRangeLabel = startDay === endDay ? `${startDay}` : `${startDay}-${endDay}`;
    const shortRange = `${dayRangeLabel} ${shortMonth} ${year}`;
    const weekNum = idx + 1;

    weeks.push({
      weekNumber: weekNum,
      label: `Pekan Ke-${weekNum} / Tanggal ${dayRangeLabel}`,
      shortRange,
      dayRangeLabel,
      startDate: dates[0],
      endDate: dates[dates.length - 1],
      dates,
    });
  });

  return weeks;
}

export function getDatesInMonth(year: number, monthIndex: number): string[] {
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const dates: string[] = [];
  for (let day = 1; day <= totalDays; day++) {
    dates.push(formatIsoDateLocal(new Date(year, monthIndex, day)));
  }
  return dates;
}

export interface PeriodCalendarStats {
  totalDays: number;
  workingDays: number;
  weekendDays: number;
  specialHolidays: HolidayItem[];
}

export function getPeriodCalendarStats(
  dates: string[],
  customHolidays: CustomHoliday[] = []
): PeriodCalendarStats {
  let workingDays = 0;
  let weekendDays = 0;
  const specialHolidays: HolidayItem[] = [];

  dates.forEach((iso) => {
    const weekend = isWeekendDate(iso);
    const holiday = getHolidayInfo(iso, customHolidays);
    if (weekend) {
      weekendDays++;
    }
    if (holiday && (holiday.type === 'national' || holiday.type === 'custom')) {
      specialHolidays.push(holiday);
    }
    if (!holiday) {
      workingDays++;
    }
  });

  return {
    totalDays: dates.length,
    workingDays,
    weekendDays,
    specialHolidays,
  };
}

export function getNationalHolidaysForYear(year: number): { date: string; name: string }[] {
  const prefix = `${year}-`;
  const list = Object.entries(NATIONAL_HOLIDAYS_BY_DATE)
    .filter(([date]) => date.startsWith(prefix))
    .map(([date, name]) => ({ date, name }));

  if (list.length > 0) {
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }

  return Object.entries(FIXED_ANNUAL_HOLIDAYS)
    .map(([mmdd, name]) => ({ date: `${year}-${mmdd}`, name }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
