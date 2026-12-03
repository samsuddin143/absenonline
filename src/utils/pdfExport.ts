import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  PeriodCalendarStats,
  WeekRange,
  getDayNameIndo,
  getHolidayInfo,
} from '../data/holidays';
import {
  AttendanceRecord,
  AttendanceStatus,
  Employee,
  HolidayItem,
  KopSettings,
  ReportFilter,
  ReportViewMode,
} from '../types';
import {
  formatDateIndo,
  formatDateShortIndo,
  getReportTitleConfig,
  resolveSignatureDate,
} from './formatters';

export interface SummaryRow {
  employee: Employee;
  hadir: number;
  sakit: number;
  izin: number;
  tanpaKeterangan: number;
  tugasLuar: number;
  meninggalkanTugas: number;
  lastJamDatang: string;
  lastJamPulang: string;
}

export type DetailDisplayRow =
  | { kind: 'record'; record: AttendanceRecord }
  | { kind: 'holiday'; date: string; dayName: string; holiday: HolidayItem };

export function getStatusShortCode(status: AttendanceStatus): string {
  switch (status) {
    case 'Sakit':
      return 'S';
    case 'Izin':
      return 'I';
    case 'Tanpa Keterangan':
      return 'TK';
    case 'Tugas Luar':
      return 'TL';
    case 'Meninggalkan Tugas':
      return 'MT';
    default:
      return '';
  }
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  if (!url) return null;

  const tryLoad = (src: string): Promise<string | null> =>
    new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 200;
          canvas.height = img.naturalHeight || 200;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });

  const direct = await tryLoad(url);
  if (direct) return direct;

  if (typeof window !== 'undefined' && window.location.origin) {
    const proxied = await tryLoad(`/api/image-proxy?url=${encodeURIComponent(url)}`);
    if (proxied) return proxied;
  }

  return null;
}

export interface PdfExportParams {
  settings: KopSettings;
  filter: ReportFilter;
  viewMode: ReportViewMode;
  selectedEmployee?: Employee;
  filteredEmployees: Employee[];
  attendance: AttendanceRecord[];
  monthIndex: number;
  year: number;
  specificDate?: string;
  weekRange?: WeekRange;
  weeksToRender: WeekRange[];
  periodStats: PeriodCalendarStats;
  detailRows: DetailDisplayRow[];
  summaryRows: SummaryRow[];
  signatureDate?: string;
}

function drawKopAndHeader(
  doc: jsPDF,
  settings: KopSettings,
  logoKiri: string | null,
  logoKanan: string | null,
  documentTitle: string,
  subtitle: string
): number {
  const MARGIN = 12.7;
  const PAGE_WIDTH = 297;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
  const centerX = PAGE_WIDTH / 2;

  const cursorY = MARGIN;
  const logoSize = 18;
  if (logoKiri) {
    doc.addImage(logoKiri, 'PNG', MARGIN + 2, cursorY, logoSize, logoSize);
  }
  if (logoKanan) {
    doc.addImage(logoKanan, 'PNG', PAGE_WIDTH - MARGIN - logoSize - 2, cursorY, logoSize, logoSize);
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text((settings.pemerintah || '').toUpperCase(), centerX, cursorY + 4, { align: 'center' });
  doc.text((settings.dinas || '').toUpperCase(), centerX, cursorY + 8.8, { align: 'center' });

  doc.setFontSize(13.5);
  doc.text((settings.namaSekolah || '').toUpperCase(), centerX, cursorY + 14.2, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(settings.alamat || '', centerX, cursorY + 18.4, {
    align: 'center',
    maxWidth: CONTENT_WIDTH - 50,
  });
  if (settings.kontak) {
    doc.text(settings.kontak, centerX, cursorY + 22, { align: 'center' });
  }

  const lineY = cursorY + 24.5;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.75);
  doc.line(MARGIN, lineY, PAGE_WIDTH - MARGIN, lineY);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, lineY + 1, PAGE_WIDTH - MARGIN, lineY + 1);

  let titleY = lineY + 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(documentTitle, centerX, titleY, { align: 'center' });
  const titleW = doc.getTextWidth(documentTitle);
  doc.setLineWidth(0.35);
  doc.line(centerX - titleW / 2, titleY + 1.1, centerX + titleW / 2, titleY + 1.1);

  titleY += 5.2;
  doc.setFontSize(9.5);
  doc.text(subtitle, centerX, titleY, { align: 'center' });

  return titleY + 4;
}

function drawNotesAndSignature(
  doc: jsPDF,
  settings: KopSettings,
  startY: number,
  holidaysInPeriod: HolidayItem[],
  signatureDate?: string
) {
  const MARGIN = 12.7;
  const PAGE_WIDTH = 297;
  const PAGE_HEIGHT = 210;

  let y = startY + 6;
  if (y + 38 > PAGE_HEIGHT - MARGIN) {
    doc.addPage();
    y = MARGIN + 6;
  }

  // Left: CATATAN KETERANGAN:
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const catatanTitle = 'CATATAN KETERANGAN:';
  doc.text(catatanTitle, MARGIN, y);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, y + 0.9, MARGIN + doc.getTextWidth(catatanTitle), y + 0.9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('1. S : SAKIT', MARGIN, y + 5.2);
  doc.text('2. I : IZIN', MARGIN, y + 9.6);
  doc.text('3. TK : TANPA KETERANGAN', MARGIN, y + 14);

  doc.text('4. TL : TUGAS LUAR', MARGIN + 48, y + 5.2);
  doc.text('5. MT : MENINGGALKAN TUGAS', MARGIN + 48, y + 9.6);
  doc.text('6. L : LIBUR (SABTU/MINGGU/NASIONAL)', MARGIN + 48, y + 14);

  const nonWeekendHolidays = holidaysInPeriod.filter(
    (h) => h.type === 'national' || h.type === 'custom'
  );
  if (nonWeekendHolidays.length > 0) {
    doc.setFontSize(7.5);
    doc.setTextColor(159, 18, 57);
    doc.text(
      `Libur Nasional/Sekolah: ${nonWeekendHolidays
        .map((h) => `${formatDateShortIndo(h.date)} (${h.name})`)
        .join(', ')}`,
      MARGIN,
      y + 19,
      { maxWidth: 165 }
    );
    doc.setTextColor(15, 23, 42);
  }

  // Right: Kepsek Signature
  const sigX = PAGE_WIDTH - MARGIN - 68;
  const resolvedDate =
    signatureDate || resolveSignatureDate(settings.tanggalTtdMode, settings.tanggalTtdManual);
  const sigDateStr = formatDateIndo(resolvedDate).toUpperCase();
  const kotaStr = (settings.kotaTtd || 'Salakan').toUpperCase();
  const jabStr = (settings.jabatanTtd || 'Kepala Sekolah').toUpperCase();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`${kotaStr}, ${sigDateStr}`, sigX, y);
  doc.text(`${jabStr},`, sigX, y + 4.4);

  doc.setFont('helvetica', 'bold');
  const namaKepsek = settings.namaKepsek || 'Kepala Sekolah';
  doc.text(namaKepsek, sigX, y + 21);
  doc.setLineWidth(0.3);
  doc.line(sigX, y + 22, sigX + doc.getTextWidth(namaKepsek), y + 22);

  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${settings.nipKepsek || '-'}`, sigX, y + 26.2);
}

export async function downloadAttendancePdf(params: PdfExportParams): Promise<void> {
  const {
    settings,
    filter,
    viewMode,
    selectedEmployee,
    filteredEmployees,
    attendance,
    monthIndex,
    year,
    specificDate,
    weekRange,
    weeksToRender,
    periodStats,
    detailRows,
    summaryRows,
    signatureDate,
  } = params;

  // A4 Landscape: 297mm x 210mm, Narrow margins: 12.7mm (1.27cm) all sides
  const MARGIN = 12.7;
  const PAGE_WIDTH = 297;
  const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2; // 271.6mm

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const [logoKiri, logoKanan] = await Promise.all([
    loadImageAsDataUrl(settings.logoKiriUrl),
    loadImageAsDataUrl(settings.logoKananUrl),
  ]);

  const titleCfg = getReportTitleConfig(
    filter,
    selectedEmployee,
    monthIndex,
    year,
    specificDate,
    weekRange
  );

  if (viewMode === 'matriks') {
    const activeWeeks: WeekRange[] = specificDate
      ? [
          {
            weekNumber: 0,
            label: `Tanggal ${formatDateIndo(specificDate)}`,
            shortRange: formatDateIndo(specificDate),
            dayRangeLabel: specificDate.split('-')[2],
            startDate: specificDate,
            endDate: specificDate,
            dates: [specificDate],
          },
        ]
      : weekRange
        ? [weekRange]
        : weeksToRender;

    const customHolidays = settings.customHolidays || [];

    activeWeeks.forEach((wk, wkIdx) => {
      if (wkIdx > 0) doc.addPage();

      const wkTitleCfg = getReportTitleConfig(
        filter,
        selectedEmployee,
        monthIndex,
        year,
        specificDate,
        specificDate ? undefined : wk
      );

      const startY = drawKopAndHeader(
        doc,
        settings,
        logoKiri,
        logoKanan,
        wkTitleCfg.documentTitle,
        wkTitleCfg.subtitle
      );

      const numDays = wk.dates.length;
      const fixedColsWidth = 6.5 + 34.9 + 18 + 22 + 25; // 106.4mm
      const remainingForDays = CONTENT_WIDTH - fixedColsWidth; // 165.2mm
      const dayWidth = remainingForDays / numDays;
      const jamColWidth = dayWidth * 0.27; // ~6.37mm on 7-day week
      const parafColWidth = dayWidth * 0.23; // ~5.43mm on 7-day week

      // Build 2-row merged header
      const row1: unknown[] = [
        { content: 'No', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        {
          content: wkTitleCfg.nameColumnHeader,
          rowSpan: 2,
          styles: { halign: 'center', valign: 'middle' },
        },
        { content: 'GOL/RUANG', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'JABATAN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      ];

      const holidayColFlags: boolean[] = [];
      const wkHolidays: HolidayItem[] = [];

      wk.dates.forEach((isoDate) => {
        const dayNum = Number(isoDate.split('-')[2]);
        const holiday = getHolidayInfo(isoDate, customHolidays);
        const isHol = Boolean(holiday);
        holidayColFlags.push(isHol);
        if (holiday) wkHolidays.push(holiday);

        row1.push({
          content: isHol ? `${dayNum} (Libur)` : String(dayNum),
          colSpan: 4,
          styles: {
            halign: 'center',
            valign: 'middle',
            fillColor: isHol ? [254, 226, 226] : [241, 245, 249],
            textColor: isHol ? [159, 18, 57] : [15, 23, 42],
          },
        });
      });

      row1.push({
        content: 'ABSENSI',
        colSpan: 5,
        styles: { halign: 'center', valign: 'middle' },
      });

      const row2: unknown[] = [];
      wk.dates.forEach((isoDate) => {
        const isHol = Boolean(getHolidayInfo(isoDate, customHolidays));
        const subStyle = {
          halign: 'center' as const,
          valign: 'middle' as const,
          fontSize: numDays >= 6 ? 5 : 6.5,
          cellPadding: { top: 1.2, bottom: 1.2, left: 0.2, right: 0.2 },
          fillColor: isHol ? ([254, 226, 226] as [number, number, number]) : ([241, 245, 249] as [number, number, number]),
          textColor: isHol ? ([159, 18, 57] as [number, number, number]) : ([15, 23, 42] as [number, number, number]),
        };
        row2.push({ content: 'Datang', styles: subStyle });
        row2.push({ content: 'Paraf', styles: subStyle });
        row2.push({ content: 'Pulang', styles: subStyle });
        row2.push({ content: 'Paraf', styles: subStyle });
      });

      ['S', 'I', 'TK', 'TL', 'MT'].forEach((code) => {
        row2.push({
          content: code,
          styles: { halign: 'center', valign: 'middle', fontSize: 6.5 },
        });
      });

      // Build body rows & collect paraf PNG map
      const attMap = new Map<string, AttendanceRecord>();
      attendance.forEach((rec) => {
        attMap.set(`${rec.employeeId}_${rec.tanggal}`, rec);
      });

      const parafCellMap = new Map<string, string>();

      const body = filteredEmployees.length
        ? filteredEmployees.map((emp, idx) => {
            const cells: unknown[] = [
              String(idx + 1),
              `${emp.nama}\n${emp.nip || '-'}`,
              emp.golRuang || '-',
              emp.jabatan || '-',
            ];

            let sCount = 0;
            let iCount = 0;
            let tkCount = 0;
            let tlCount = 0;
            let mtCount = 0;

            wk.dates.forEach((isoDate, dayIdx) => {
              const rec = attMap.get(`${emp.id}_${isoDate}`);
              const holiday = getHolidayInfo(isoDate, customHolidays);
              const baseCol = 4 + dayIdx * 4;
              const parafDatangColIdx = baseCol + 1;
              const parafPulangColIdx = baseCol + 3;

              if (rec) {
                if (rec.keterangan === 'Hadir') {
                  cells.push(rec.jamDatang && rec.jamDatang !== '-' ? rec.jamDatang : '');
                  cells.push('');
                  cells.push(rec.jamPulang && rec.jamPulang !== '-' ? rec.jamPulang : '');
                  cells.push('');
                  if (rec.parafDatang && rec.parafDatang.startsWith('data:image/')) {
                    parafCellMap.set(`${idx}_${parafDatangColIdx}`, rec.parafDatang);
                  }
                  if (rec.parafPulang && rec.parafPulang.startsWith('data:image/')) {
                    parafCellMap.set(`${idx}_${parafPulangColIdx}`, rec.parafPulang);
                  }
                } else {
                  const code = getStatusShortCode(rec.keterangan);
                  if (rec.keterangan === 'Sakit') sCount++;
                  else if (rec.keterangan === 'Izin') iCount++;
                  else if (rec.keterangan === 'Tanpa Keterangan') tkCount++;
                  else if (rec.keterangan === 'Tugas Luar') tlCount++;
                  else if (rec.keterangan === 'Meninggalkan Tugas') mtCount++;
                  cells.push(code);
                  cells.push('-');
                  cells.push(code);
                  cells.push('-');
                }
              } else if (holiday) {
                cells.push('L');
                cells.push('L');
                cells.push('L');
                cells.push('L');
              } else {
                cells.push('');
                cells.push('');
                cells.push('');
                cells.push('');
              }
            });

            cells.push(sCount > 0 ? String(sCount) : '');
            cells.push(iCount > 0 ? String(iCount) : '');
            cells.push(tkCount > 0 ? String(tkCount) : '');
            cells.push(tlCount > 0 ? String(tlCount) : '');
            cells.push(mtCount > 0 ? String(mtCount) : '');

            return cells;
          })
        : [
            [
              '-',
              'Belum ada data pegawai pada filter ini.',
              '-',
              '-',
              ...Array(numDays * 4 + 5).fill(''),
            ],
          ];

      const columnStyles: Record<number, Record<string, unknown>> = {
        0: { cellWidth: 6.5, halign: 'center' },
        1: { cellWidth: 34.9, halign: 'left', fontStyle: 'bold', fontSize: 6.8 },
        2: { cellWidth: 18, halign: 'center', fontSize: 6.5 },
        3: { cellWidth: 22, halign: 'center', fontSize: 6.5 },
      };

      for (let d = 0; d < numDays; d++) {
        const base = 4 + d * 4;
        const timeFontSize = numDays >= 6 ? 5.6 : 6.8;
        const timePad = { top: 1.2, bottom: 1.2, left: 0.25, right: 0.25 };
        columnStyles[base] = {
          cellWidth: jamColWidth,
          halign: 'center',
          fontSize: timeFontSize,
          cellPadding: timePad,
        };
        columnStyles[base + 1] = {
          cellWidth: parafColWidth,
          halign: 'center',
          fontSize: 5.5,
          cellPadding: 0.5,
        };
        columnStyles[base + 2] = {
          cellWidth: jamColWidth,
          halign: 'center',
          fontSize: timeFontSize,
          cellPadding: timePad,
        };
        columnStyles[base + 3] = {
          cellWidth: parafColWidth,
          halign: 'center',
          fontSize: 5.5,
          cellPadding: 0.5,
        };
      }

      const absStartIdx = 4 + numDays * 4;
      for (let k = 0; k < 5; k++) {
        columnStyles[absStartIdx + k] = { cellWidth: 5, halign: 'center', fontSize: 6.8 };
      }

      autoTable(doc, {
        startY,
        head: [row1 as never, row2 as never],
        body: body as never,
        margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
        tableWidth: CONTENT_WIDTH,
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 7,
          cellPadding: 1.2,
          minCellHeight: 8.5,
          textColor: [15, 23, 42],
          lineColor: [30, 41, 59],
          lineWidth: 0.25,
          valign: 'middle',
          overflow: 'linebreak',
        },
        headStyles: {
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42],
          fontStyle: 'bold',
          halign: 'center',
          fontSize: 7,
          minCellHeight: 5.2,
        },
        columnStyles: columnStyles as never,
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index >= 4 && data.column.index < absStartIdx) {
            const dayOffset = Math.floor((data.column.index - 4) / 4);
            if (holidayColFlags[dayOffset]) {
              data.cell.styles.fillColor = [254, 242, 242];
              data.cell.styles.textColor = [159, 18, 57];
            }
          }
        },
        didDrawCell: (data) => {
          if (data.section === 'body') {
            const imgData = parafCellMap.get(`${data.row.index}_${data.column.index}`);
            if (imgData) {
              const pad = 0.5;
              const availW = Math.max(3, data.cell.width - pad * 2);
              const availH = Math.max(3, data.cell.height - pad * 2);
              const drawW = Math.min(availW, availH * 2.5);
              const drawH = drawW / 2.5;
              const drawX = data.cell.x + (data.cell.width - drawW) / 2;
              const drawY = data.cell.y + (data.cell.height - drawH) / 2;
              try {
                doc.addImage(imgData, 'PNG', drawX, drawY, drawW, drawH);
              } catch {
                // Ignore invalid image data
              }
            }
          }
        },
      });

      const finalY =
        (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
        startY + 20;
      drawNotesAndSignature(doc, settings, finalY, wkHolidays, signatureDate);
    });

    doc.save(`Daftar_Hadir_${titleCfg.fileSlug}_${titleCfg.periodSlug}.pdf`);
    return;
  }

  // Detail & Ringkasan fallback modes
  const startY = drawKopAndHeader(
    doc,
    settings,
    logoKiri,
    logoKanan,
    titleCfg.documentTitle,
    titleCfg.subtitle
  );

  if (viewMode === 'detail') {
    const head = [
      [
        'No',
        titleCfg.nameColumnHeader,
        'Gol/Ruang & Jabatan',
        'Tanggal',
        'Jam Masuk',
        'Paraf Datang',
        'Jam Pulang',
        'Paraf Pulang',
        'Keterangan',
      ],
    ];

    const detailParafMap = new Map<string, string>();
    const body = detailRows.length
      ? detailRows.map((row, idx) => {
          if (row.kind === 'holiday') {
            return [
              String(idx + 1),
              `${row.dayName} — Hari Libur`,
              '-',
              formatDateShortIndo(row.date),
              'LIBUR',
              '-',
              'LIBUR',
              '-',
              row.holiday.name,
            ];
          }
          const rec = row.record;
          const hasDatangParaf = Boolean(
            rec.parafDatang && rec.parafDatang.startsWith('data:image/')
          );
          const hasPulangParaf = Boolean(
            rec.parafPulang && rec.parafPulang.startsWith('data:image/')
          );
          if (hasDatangParaf && rec.parafDatang) {
            detailParafMap.set(`${idx}_5`, rec.parafDatang);
          }
          if (hasPulangParaf && rec.parafPulang) {
            detailParafMap.set(`${idx}_7`, rec.parafPulang);
          }
          return [
            String(idx + 1),
            `${rec.nama}\n${rec.nip || '-'}`,
            `${rec.golRuang || '-'} / ${rec.jabatan || '-'}`,
            formatDateShortIndo(rec.tanggal),
            rec.jamDatang || '-',
            hasDatangParaf ? '' : '-',
            rec.jamPulang || '-',
            hasPulangParaf ? '' : '-',
            rec.catatan ? `${rec.keterangan} (${rec.catatan})` : rec.keterangan,
          ];
        })
      : [['-', 'Belum ada data absensi pada filter ini.', '-', '-', '-', '-', '-', '-', '-']];

    autoTable(doc, {
      startY,
      head,
      body,
      margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
      tableWidth: CONTENT_WIDTH,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 2,
        minCellHeight: detailParafMap.size > 0 ? 10 : 7,
        textColor: [15, 23, 42],
        lineColor: [30, 41, 59],
        lineWidth: 0.25,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 56 },
        2: { cellWidth: 52 },
        3: { cellWidth: 24, halign: 'center' },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 22, halign: 'center' },
        6: { cellWidth: 20, halign: 'center' },
        7: { cellWidth: 22, halign: 'center' },
        8: { cellWidth: 45.6 },
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          const item = detailRows[data.row.index];
          if (item && item.kind === 'holiday') {
            data.cell.styles.fillColor = [254, 242, 242];
            data.cell.styles.textColor = [159, 18, 57];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
      didDrawCell: (data) => {
        if (data.section === 'body') {
          const imgData = detailParafMap.get(`${data.row.index}_${data.column.index}`);
          if (imgData) {
            const availW = Math.max(6, data.cell.width - 3);
            const availH = Math.max(4, data.cell.height - 2);
            const drawW = Math.min(availW, availH * 2.5);
            const drawH = drawW / 2.5;
            const drawX = data.cell.x + (data.cell.width - drawW) / 2;
            const drawY = data.cell.y + (data.cell.height - drawH) / 2;
            try {
              doc.addImage(imgData, 'PNG', drawX, drawY, drawW, drawH);
            } catch {
              // Ignore invalid image data
            }
          }
        }
      },
    });
  } else {
    const head = [
      [
        'No',
        titleCfg.nameColumnHeader,
        'Gol/Ruang & Jabatan',
        'Jam Masuk',
        'Jam Pulang',
        'Hadir',
        'S',
        'I',
        'TK',
        'TL',
        'MT',
      ],
    ];

    const body = summaryRows.length
      ? summaryRows.map((row, idx) => [
          String(idx + 1),
          `${row.employee.nama}\n${row.employee.nip || '-'}`,
          `${row.employee.golRuang || '-'} / ${row.employee.jabatan || '-'}`,
          row.lastJamDatang || '-',
          row.lastJamPulang || '-',
          String(row.hadir),
          row.sakit > 0 ? String(row.sakit) : '',
          row.izin > 0 ? String(row.izin) : '',
          row.tanpaKeterangan > 0 ? String(row.tanpaKeterangan) : '',
          row.tugasLuar > 0 ? String(row.tugasLuar) : '',
          row.meninggalkanTugas > 0 ? String(row.meninggalkanTugas) : '',
        ])
      : [['-', 'Belum ada data pegawai pada filter ini.', '-', '-', '-', '0', '', '', '', '', '']];

    autoTable(doc, {
      startY,
      head,
      body,
      margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
      tableWidth: CONTENT_WIDTH,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 2,
        textColor: [15, 23, 42],
        lineColor: [30, 41, 59],
        lineWidth: 0.25,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 74 },
        2: { cellWidth: 70 },
        3: { cellWidth: 25, halign: 'center' },
        4: { cellWidth: 25, halign: 'center' },
        5: { cellWidth: 14, halign: 'center' },
        6: { cellWidth: 10.7, halign: 'center' },
        7: { cellWidth: 10.7, halign: 'center' },
        8: { cellWidth: 10.7, halign: 'center' },
        9: { cellWidth: 10.7, halign: 'center' },
        10: { cellWidth: 10.8, halign: 'center' },
      },
    });
  }

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? startY + 20;
  drawNotesAndSignature(doc, settings, finalY, periodStats.specialHolidays, signatureDate);

  doc.save(`Daftar_Hadir_${titleCfg.fileSlug}_${titleCfg.periodSlug}.pdf`);
}
