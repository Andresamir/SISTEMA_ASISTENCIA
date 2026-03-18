import { useState, useRef, useMemo, useCallback } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import StudentSearchPanel from './components/StudentSearchPanel';
import ReportConfigPanel, { type ReportConfig } from './components/ReportConfigPanel';
import AttendanceSummaryStats from './components/AttendanceSummaryStats';
import PDFPreview from './components/PDFPreview';
import { useStudentsStore } from '../../hooks/useStudentsStore';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import type { Student } from '../../types';

const today = new Date();
const currentMonth = String(today.getMonth() + 1).padStart(2, '0');
const currentYear = String(today.getFullYear());

const defaultConfig: ReportConfig = {
  period: 'month',
  month: currentMonth,
  year: currentYear,
  dateFrom: today.toISOString().split('T')[0],
  dateTo: today.toISOString().split('T')[0],
};

const MONTH_NAMES: Record<string, string> = {
  '01': 'Enero', '02': 'Febrero', '03': 'Marzo', '04': 'Abril',
  '05': 'Mayo', '06': 'Junio', '07': 'Julio', '08': 'Agosto',
  '09': 'Septiembre', '10': 'Octubre', '11': 'Noviembre', '12': 'Diciembre',
};

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Genera todos los días hábiles (lun-vie) entre dos fechas inclusive
function getWorkdaysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  const cur = new Date(from + 'T12:00:00');
  const end = new Date(to + 'T12:00:00');
  while (cur <= end) {
    const dow = cur.getDay();
    if (dow !== 0 && dow !== 6) {
      days.push(cur.toISOString().split('T')[0]);
    }
    cur.setDate(cur.getDate() + 1);
  }
  return days;
}

// Dado un ReportConfig, devuelve el rango [from, to] en formato YYYY-MM-DD
function getPeriodRange(config: ReportConfig): { from: string; to: string } {
  const todayStr = new Date().toISOString().split('T')[0];

  if (config.period === 'month') {
    const lastDay = new Date(Number(config.year), Number(config.month), 0).getDate();
    const rawTo = `${config.year}-${config.month}-${String(lastDay).padStart(2, '0')}`;
    return {
      from: `${config.year}-${config.month}-01`,
      to: rawTo > todayStr ? todayStr : rawTo,
    };
  }
  if (config.period === 'year') {
    const rawTo = `${config.year}-12-31`;
    return {
      from: `${config.year}-01-01`,
      to: rawTo > todayStr ? todayStr : rawTo,
    };
  }
  // Rango personalizado: también limitar al día de hoy
  const rawTo = config.dateTo;
  return {
    from: config.dateFrom,
    to: rawTo > todayStr ? todayStr : rawTo,
  };
}

function getPeriodLabel(config: ReportConfig): string {
  if (config.period === 'month') return `${MONTH_NAMES[config.month]} ${config.year}`;
  if (config.period === 'year') return `Año Escolar ${config.year}`;
  const fmt = (d: string) => { const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}`; };
  return `${fmt(config.dateFrom)} — ${fmt(config.dateTo)}`;
}

function getGeneratedDate(): string {
  return today.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
}

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function getDayName(dateStr: string) {
  return DAY_NAMES[new Date(dateStr + 'T12:00:00').getDay()];
}

export default function StudentReportPage() {
  const { students } = useStudentsStore();
  const { records } = useAttendanceStore();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [reportConfig, setReportConfig] = useState<ReportConfig>(defaultConfig);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const previewRef = useRef<HTMLDivElement>(null);

  // Registros REALES del alumno en el período
  const realRecords = useMemo(() => {
    if (!selectedStudent) return [];
    return records.filter((r) => {
      if (r.studentId !== selectedStudent.id) return false;
      if (reportConfig.period === 'month') {
        const [y, m] = r.date.split('-');
        return y === reportConfig.year && m === reportConfig.month;
      }
      if (reportConfig.period === 'year') {
        return r.date.startsWith(reportConfig.year);
      }
      return r.date >= reportConfig.dateFrom && r.date <= reportConfig.dateTo;
    });
  }, [selectedStudent, records, reportConfig]);

  // Registros COMPLETOS: reales + faltas automáticas para días hábiles sin registro
  const filteredRecords = useMemo(() => {
    if (!selectedStudent) return [];

    const todayStr = new Date().toISOString().split('T')[0];
    const { from, to } = getPeriodRange(reportConfig);
    const effectiveTo = to > todayStr ? todayStr : to;

    if (from > effectiveTo) return realRecords;

    // Si no hay registros reales, no generar faltas automáticas
    if (realRecords.length === 0) return [];

    // El rango empieza desde el primer registro real del alumno (no desde el inicio del período)
    const firstRealDate = [...realRecords].sort((a, b) => a.date.localeCompare(b.date))[0].date;
    const effectiveFrom = firstRealDate > from ? firstRealDate : from;

    const workdays = getWorkdaysBetween(effectiveFrom, effectiveTo);
    const registeredDates = new Set(realRecords.map((r) => r.date));

    const autoFaltas = workdays
      .filter((d) => !registeredDates.has(d))
      .map((d) => ({
        id: `auto-absent-${selectedStudent.id}-${d}`,
        studentId: selectedStudent.id,
        studentName: selectedStudent.fullName,
        date: d,
        time: '--:--',
        status: 'Falta' as const,
        method: 'Manual' as const,
        registeredBy: 'Sistema',
      }));

    return [...realRecords, ...autoFaltas].sort((a, b) => a.date.localeCompare(b.date));
  }, [selectedStudent, realRecords, reportConfig]);

  const presentes = filteredRecords.filter((r) => r.status === 'Presente').length;
  const tardanzas = filteredRecords.filter((r) => r.status === 'Tardanza').length;
  const faltas = filteredRecords.filter((r) => r.status === 'Falta').length;

  const handleGeneratePDF = useCallback(async () => {
    if (!selectedStudent) return;
    setIsGenerating(true);
    try {
      const jsPDFModule = await import('jspdf');
      const jsPDF = jsPDFModule.default;

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const PW = 210; // page width mm
      const PH = 297; // page height mm
      const ML = 14;  // margin left
      const MR = 14;  // margin right
      const CW = PW - ML - MR; // content width
      const total = filteredRecords.length;
      const pctAsistencia = total > 0 ? Math.round(((presentes + tardanzas) / total) * 100) : 0;
      const sortedRecords = [...filteredRecords].sort((a, b) => a.date.localeCompare(b.date));
      const periodLabel = getPeriodLabel(reportConfig);
      const generatedDate = getGeneratedDate();

      // ── helpers ──
      const hex2rgb = (hex: string): [number, number, number] => {
        const h = hex.replace('#', '');
        return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
      };
      const setFill = (hex: string) => { const [r,g,b] = hex2rgb(hex); doc.setFillColor(r,g,b); };
      const setDraw = (hex: string) => { const [r,g,b] = hex2rgb(hex); doc.setDrawColor(r,g,b); };
      const setTxt  = (hex: string) => { const [r,g,b] = hex2rgb(hex); doc.setTextColor(r,g,b); };

      let y = 0;

      // ══════════ ENCABEZADO ══════════
      setFill('#071544'); doc.rect(0, 0, PW, 38, 'F');
      // línea dorada inferior
      setFill('#D4A017'); doc.rect(0, 38, PW, 1.2, 'F');

      // Círculo avatar institución
      setFill('#1A3580'); doc.circle(ML + 10, 19, 10, 'F');
      setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(14);
      doc.text('BP', ML + 10, 20.5, { align: 'center' });

      // Nombre institución
      setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(7);
      doc.text('INSTITUCIÓN EDUCATIVA PRIVADA', ML + 24, 13);
      setTxt('#FFFFFF'); doc.setFont('helvetica','bold'); doc.setFontSize(14);
      doc.text('"Blas Pascal"', ML + 24, 21);
      setTxt('#AAAACC'); doc.setFont('helvetica','normal'); doc.setFontSize(7);
      doc.text('Sistema de Control de Asistencia Escolar', ML + 24, 27);

      // Caja período (derecha)
      const boxX = PW - MR - 52;
      setFill('#0A1F5C'); doc.roundedRect(boxX, 6, 52, 26, 2, 2, 'F');
      setDraw('#D4A017'); doc.setLineWidth(0.4); doc.roundedRect(boxX, 6, 52, 26, 2, 2, 'S');
      setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(6.5);
      doc.text('REPORTE DE ASISTENCIA', boxX + 26, 12, { align: 'center' });
      setTxt('#FFFFFF'); doc.setFont('helvetica','bold'); doc.setFontSize(8);
      doc.text(periodLabel, boxX + 26, 18, { align: 'center' });
      setTxt('#AAAACC'); doc.setFont('helvetica','normal'); doc.setFontSize(6);
      doc.text(`Generado: ${generatedDate}`, boxX + 26, 24, { align: 'center' });

      y = 42;

      // ══════════ DATOS DEL ALUMNO ══════════
      setFill('#F8FAFC'); doc.rect(0, y, PW, 32, 'F');
      setDraw('#E2E8F0'); doc.setLineWidth(0.3); doc.line(0, y + 32, PW, y + 32);

      // Caja azul alumno
      setFill('#071544'); doc.roundedRect(ML, y + 3, 72, 26, 2, 2, 'F');
      // Avatar
      setFill('#1A3580'); doc.circle(ML + 10, y + 16, 8, 'F');
      setDraw('#D4A017'); doc.setLineWidth(0.5); doc.circle(ML + 10, y + 16, 8, 'S');
      setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(11);
      doc.text(selectedStudent.fullName.charAt(0).toUpperCase(), ML + 10, y + 18.5, { align: 'center' });

      // Nombre
      setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(6);
      doc.text('ALUMNO', ML + 22, y + 8);
      setTxt('#FFFFFF'); doc.setFont('helvetica','bold'); doc.setFontSize(9);
      const nameLines = doc.splitTextToSize(selectedStudent.fullName, 46);
      doc.text(nameLines[0], ML + 22, y + 14);
      if (nameLines[1]) doc.text(nameLines[1], ML + 22, y + 19);

      // DNI badge
      setFill('#D4A01740'); doc.roundedRect(ML + 22, y + 20, 20, 6, 1, 1, 'F');
      setDraw('#D4A017'); doc.setLineWidth(0.3); doc.roundedRect(ML + 22, y + 20, 20, 6, 1, 1, 'S');
      setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(5.5);
      doc.text('DNI:', ML + 24, y + 24);
      setTxt('#FFFFFF'); doc.setFont('helvetica','bold'); doc.setFontSize(7);
      doc.text(selectedStudent.dni, ML + 31, y + 24);

      // Grid info
      const infoItems = [
        { label: 'Nivel',    value: selectedStudent.level },
        { label: 'Grado',    value: selectedStudent.grade },
        { label: 'Sección',  value: selectedStudent.section },
        { label: 'Tutor',    value: selectedStudent.tutorName },
        { label: 'Telegram', value: selectedStudent.tutorTelegram },
        { label: 'Estado',   value: selectedStudent.status },
      ];
      const colW = (CW - 74) / 3;
      infoItems.forEach((item, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const ix = ML + 76 + col * (colW + 2);
        const iy = y + 4 + row * 14;
        setFill('#FFFFFF'); doc.roundedRect(ix, iy, colW, 12, 1, 1, 'F');
        setDraw('#E2E8F0'); doc.setLineWidth(0.2); doc.roundedRect(ix, iy, colW, 12, 1, 1, 'S');
        setTxt('#64748B'); doc.setFont('helvetica','bold'); doc.setFontSize(5.5);
        doc.text(item.label.toUpperCase(), ix + 3, iy + 5);
        setTxt('#0F172A'); doc.setFont('helvetica','bold'); doc.setFontSize(7.5);
        const val = doc.splitTextToSize(String(item.value ?? '—'), colW - 6);
        doc.text(val[0], ix + 3, iy + 10);
      });

      y += 36;

      // ══════════ RESUMEN ESTADÍSTICO ══════════
      setDraw('#E2E8F0'); doc.setLineWidth(0.3); doc.line(0, y + 28, PW, y + 28);

      // Título sección
      setFill('#D4A017'); doc.rect(ML, y + 4, 2, 6, 'F');
      setTxt('#071544'); doc.setFont('helvetica','bold'); doc.setFontSize(7);
      doc.text('RESUMEN GENERAL DEL PERÍODO', ML + 5, y + 10);

      // 5 tarjetas estadísticas
      const stats = [
        { label: 'Total Días',   value: String(total),           color: '#071544', bg: '#EEF2FF' },
        { label: 'Presente',     value: String(presentes),       color: '#059669', bg: '#ECFDF5' },
        { label: 'Tardanza',     value: String(tardanzas),       color: '#D97706', bg: '#FFFBEB' },
        { label: 'Falta',        value: String(faltas),          color: '#DC2626', bg: '#FEF2F2' },
        { label: '% Asistencia', value: `${pctAsistencia}%`,     color: pctAsistencia >= 80 ? '#059669' : pctAsistencia >= 60 ? '#D97706' : '#DC2626', bg: '#F8FAFC' },
      ];
      const cardW = (CW - 8) / 5;
      stats.forEach((s, i) => {
        const cx = ML + i * (cardW + 2);
        const cy = y + 14;
        setFill(s.bg); doc.roundedRect(cx, cy, cardW, 12, 1.5, 1.5, 'F');
        setTxt(s.color); doc.setFont('helvetica','bold'); doc.setFontSize(11);
        doc.text(s.value, cx + cardW / 2, cy + 7.5, { align: 'center' });
        setTxt('#64748B'); doc.setFont('helvetica','normal'); doc.setFontSize(5.5);
        doc.text(s.label.toUpperCase(), cx + cardW / 2, cy + 11, { align: 'center' });
      });

      y += 32;

      // Barra de progreso
      setFill('#F1F5F9'); doc.roundedRect(ML, y, CW, 10, 1, 1, 'F');
      const pctColor = pctAsistencia >= 80 ? '#059669' : pctAsistencia >= 60 ? '#D97706' : '#DC2626';
      const barW = (CW * pctAsistencia) / 100;
      setFill(pctColor); doc.roundedRect(ML, y, barW, 10, 1, 1, 'F');
      setTxt('#FFFFFF'); doc.setFont('helvetica','bold'); doc.setFontSize(6.5);
      if (barW > 12) doc.text(`${pctAsistencia}%`, ML + barW / 2, y + 6.5, { align: 'center' });

      y += 14;

      // ══════════ TABLA DE ASISTENCIA ══════════
      // Título
      setFill('#D4A017'); doc.rect(ML, y, 2, 6, 'F');
      setTxt('#071544'); doc.setFont('helvetica','bold'); doc.setFontSize(7);
      doc.text(`DETALLE COMPLETO DE ASISTENCIA — ${sortedRecords.length} registros`, ML + 5, y + 5);
      y += 10;

      if (sortedRecords.length === 0) {
        setFill('#F8FAFC'); doc.roundedRect(ML, y, CW, 16, 2, 2, 'F');
        setTxt('#94A3B8'); doc.setFont('helvetica','normal'); doc.setFontSize(9);
        doc.text('No hay registros de asistencia en este período', PW / 2, y + 10, { align: 'center' });
      } else {
        // Columnas: N° | DNI | Apellidos y Nombres | Fecha | Día | Hora | Estado | Método
        const cols = [
          { label: 'N°',                  w: 8 },
          { label: 'DNI',                 w: 20 },
          { label: 'Apellidos y Nombres', w: 52 },
          { label: 'Fecha',               w: 20 },
          { label: 'Día',                 w: 18 },
          { label: 'Hora',                w: 16 },
          { label: 'Estado',              w: 22 },
          { label: 'Método',              w: 16 },
        ];
        const ROW_H = 7;
        const HEAD_H = 8;

        const drawTableHeader = (startY: number) => {
          setFill('#071544'); doc.rect(ML, startY, CW, HEAD_H, 'F');
          setDraw('#D4A017'); doc.setLineWidth(0.4); doc.line(ML, startY + HEAD_H, ML + CW, startY + HEAD_H);
          let cx = ML;
          cols.forEach((col) => {
            setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(6);
            doc.text(col.label, cx + col.w / 2, startY + 5.5, { align: 'center' });
            cx += col.w;
          });
          return startY + HEAD_H;
        };

        const drawRow = (record: typeof sortedRecords[0], idx: number, startY: number) => {
          const dayName = getDayName(record.date);
          const isWeekend = dayName === 'Sábado' || dayName === 'Domingo';
          const rowBg = isWeekend ? '#FFFBEB' : idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
          setFill(rowBg); doc.rect(ML, startY, CW, ROW_H, 'F');
          setDraw('#F1F5F9'); doc.setLineWidth(0.2); doc.line(ML, startY + ROW_H, ML + CW, startY + ROW_H);

          let cx = ML;
          const midY = startY + ROW_H / 2 + 1.5;

          // N°
          setTxt('#94A3B8'); doc.setFont('helvetica','bold'); doc.setFontSize(6.5);
          doc.text(String(idx + 1), cx + cols[0].w / 2, midY, { align: 'center' });
          cx += cols[0].w;

          // DNI
          setFill('#EEF2FF'); doc.roundedRect(cx + 1, startY + 1.5, cols[1].w - 2, ROW_H - 3, 1, 1, 'F');
          setTxt('#071544'); doc.setFont('helvetica','bold'); doc.setFontSize(6.5);
          doc.text(selectedStudent.dni, cx + cols[1].w / 2, midY, { align: 'center' });
          cx += cols[1].w;

          // Nombre
          setTxt('#0F172A'); doc.setFont('helvetica','bold'); doc.setFontSize(7);
          const nameText = doc.splitTextToSize(selectedStudent.fullName, cols[2].w - 4);
          doc.text(nameText[0], cx + 2, midY);
          cx += cols[2].w;

          // Fecha
          setTxt('#0F172A'); doc.setFont('helvetica','bold'); doc.setFontSize(7);
          doc.text(formatDate(record.date), cx + cols[3].w / 2, midY, { align: 'center' });
          cx += cols[3].w;

          // Día
          const dayBg = isWeekend ? '#FEF9C3' : '#071544';
          const dayTxt = isWeekend ? '#854D0E' : '#F0C040';
          setFill(dayBg); doc.roundedRect(cx + 1, startY + 1.5, cols[4].w - 2, ROW_H - 3, 1, 1, 'F');
          setTxt(dayTxt); doc.setFont('helvetica','bold'); doc.setFontSize(6);
          doc.text(dayName.substring(0, 3).toUpperCase(), cx + cols[4].w / 2, midY, { align: 'center' });
          cx += cols[4].w;

          // Hora
          const horaVal = record.status === 'Falta' ? '—' : (record.time ?? '—');
          setTxt(record.status === 'Falta' ? '#94A3B8' : '#071544');
          doc.setFont('helvetica','bold'); doc.setFontSize(7);
          doc.text(horaVal, cx + cols[5].w / 2, midY, { align: 'center' });
          cx += cols[5].w;

          // Estado
          const statusColors: Record<string, { bg: string; txt: string }> = {
            Presente: { bg: '#DCFCE7', txt: '#166534' },
            Tardanza: { bg: '#FEF9C3', txt: '#854D0E' },
            Falta:    { bg: '#FEE2E2', txt: '#991B1B' },
          };
          const sc = statusColors[record.status] ?? { bg: '#F1F5F9', txt: '#475569' };
          setFill(sc.bg); doc.roundedRect(cx + 1, startY + 1.5, cols[6].w - 2, ROW_H - 3, 2, 2, 'F');
          setTxt(sc.txt); doc.setFont('helvetica','bold'); doc.setFontSize(6.5);
          doc.text(record.status, cx + cols[6].w / 2, midY, { align: 'center' });
          cx += cols[6].w;

          // Método
          setTxt('#475569'); doc.setFont('helvetica','normal'); doc.setFontSize(6.5);
          doc.text(record.method ?? '—', cx + cols[7].w / 2, midY, { align: 'center' });
        };

        const drawTotalsRow = (startY: number) => {
          setFill('#071544'); doc.rect(ML, startY, CW, ROW_H + 1, 'F');
          setDraw('#D4A017'); doc.setLineWidth(0.4); doc.line(ML, startY, ML + CW, startY);
          const midY = startY + (ROW_H + 1) / 2 + 1.5;
          setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(7);
          doc.text('TOTALES', ML + 4, midY);
          doc.text(`${total} días`, ML + 30, midY);
          setTxt('#86EFAC'); doc.text(`P: ${presentes}`, ML + 80, midY);
          setTxt('#FDE047'); doc.text(`T: ${tardanzas}`, ML + 100, midY);
          setTxt('#FCA5A5'); doc.text(`F: ${faltas}`, ML + 120, midY);
          const pctFinalColor = pctAsistencia >= 80 ? '#86EFAC' : pctAsistencia >= 60 ? '#FDE047' : '#FCA5A5';
          setTxt(pctFinalColor); doc.setFont('helvetica','bold'); doc.setFontSize(8);
          doc.text(`${pctAsistencia}% Asistencia`, ML + CW - 2, midY, { align: 'right' });
        };

        const FOOTER_H = 14;
        const MARGIN_BOTTOM = FOOTER_H + 4;

        // Dibujar encabezado de tabla
        y = drawTableHeader(y);

        sortedRecords.forEach((record, idx) => {
          // ¿Cabe la fila en la página actual?
          const spaceLeft = PH - y - MARGIN_BOTTOM;
          const needsTotal = idx === sortedRecords.length - 1;
          const neededSpace = ROW_H + (needsTotal ? ROW_H + 1 : 0);

          if (spaceLeft < neededSpace) {
            // Nueva página
            doc.addPage();
            y = 10;
            y = drawTableHeader(y);
          }

          drawRow(record, idx, y);
          y += ROW_H;
        });

        // Fila de totales
        if (PH - y - MARGIN_BOTTOM < ROW_H + 1) {
          doc.addPage();
          y = 10;
        }
        drawTotalsRow(y);
        y += ROW_H + 1;
      }

      // ══════════ PIE DE PÁGINA ══════════
      const totalPages = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        const footerY = PH - 12;
        setFill('#071544'); doc.rect(0, footerY, PW, 12, 'F');
        setFill('#D4A017'); doc.rect(0, footerY, PW, 0.8, 'F');
        setTxt('#AAAACC'); doc.setFont('helvetica','normal'); doc.setFontSize(6);
        doc.text('I.E.P. "Blas Pascal" · Sistema de Control de Asistencia', ML, footerY + 7);
        setTxt('#F0C040'); doc.setFont('helvetica','bold'); doc.setFontSize(6);
        doc.text(`Generado: ${generatedDate}`, PW / 2, footerY + 7, { align: 'center' });
        setTxt('#AAAACC'); doc.setFont('helvetica','normal'); doc.setFontSize(6);
        doc.text(`Pág. ${p} / ${totalPages}`, PW - MR, footerY + 7, { align: 'right' });
      }

      const safeName = selectedStudent.fullName.replace(/\s+/g, '_');
      const periodLabelFile = getPeriodLabel(reportConfig).replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
      doc.save(`Reporte_${safeName}_${periodLabelFile}.pdf`);

      setSuccessMsg('¡PDF descargado correctamente!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Error generando PDF:', err);
    } finally {
      setIsGenerating(false);
    }
  }, [selectedStudent, reportConfig, filteredRecords, presentes, tardanzas, faltas]);

  return (
    <MainLayout title="Reporte por Alumno" subtitle="Genera y descarga el reporte de asistencia individual en PDF">
      <div className="space-y-5">

        {successMsg && (
          <div className="fixed top-6 right-6 z-50 bg-green-500 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 animate-bounce">
            <i className="ri-checkbox-circle-fill text-xl"></i>
            <span className="text-sm font-semibold">{successMsg}</span>
          </div>
        )}

        <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 flex items-center justify-center flex-shrink-0 mt-0.5">
            <i className="ri-information-line text-amber-600 text-xl"></i>
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-900">¿Cómo generar el reporte?</p>
            <p className="text-xs text-amber-700 mt-1">
              1. Busca al alumno por nombre o DNI · 2. Selecciona el período (mes, rango o año) · 3. Haz clic en <strong>Generar PDF</strong>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <StudentSearchPanel
            students={students}
            selectedStudent={selectedStudent}
            onSelect={setSelectedStudent}
          />
          <ReportConfigPanel config={reportConfig} onChange={setReportConfig} />
        </div>

        {selectedStudent && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                <i className="ri-bar-chart-2-line text-teal-600"></i>
                Resumen: {getPeriodLabel(reportConfig)}
              </h3>
              <span className="text-xs text-gray-500">{filteredRecords.length} registros encontrados</span>
            </div>
            <AttendanceSummaryStats
              total={filteredRecords.length}
              presentes={presentes}
              tardanzas={tardanzas}
              faltas={faltas}
            />
          </div>
        )}

        {selectedStudent && (
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center justify-center gap-2 px-5 py-3 border-2 rounded-xl font-semibold text-sm transition-all cursor-pointer whitespace-nowrap"
              style={{ borderColor: '#071544', color: '#071544', background: showPreview ? '#EEF2FF' : '#fff' }}
            >
              <i className={`${showPreview ? 'ri-eye-off-line' : 'ri-eye-line'} text-base`}></i>
              {showPreview ? 'Ocultar Vista Previa' : 'Ver Vista Previa'}
            </button>

            <button
              onClick={handleGeneratePDF}
              disabled={isGenerating || !selectedStudent}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer whitespace-nowrap shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #071544, #1A3580)', color: '#F0C040' }}
            >
              {isGenerating ? (
                <>
                  <i className="ri-loader-4-line text-base animate-spin"></i>
                  Generando PDF...
                </>
              ) : (
                <>
                  <i className="ri-file-pdf-2-line text-base"></i>
                  Descargar PDF
                </>
              )}
            </button>
          </div>
        )}

        {selectedStudent && showPreview && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg">
              <i className="ri-eye-line text-gray-500 text-sm"></i>
              <span className="text-xs font-medium text-gray-600">Vista previa del documento PDF</span>
              <span className="ml-auto text-xs text-gray-400">Escala reducida para visualización</span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-lg">
              <div style={{ transform: 'scale(0.85)', transformOrigin: 'top left', width: '794px' }}>
                <PDFPreview
                  ref={previewRef}
                  student={selectedStudent}
                  records={filteredRecords}
                  periodLabel={getPeriodLabel(reportConfig)}
                  generatedDate={getGeneratedDate()}
                />
              </div>
            </div>
          </div>
        )}

        {selectedStudent && !showPreview && (
          <div style={{ position: 'absolute', left: '-9999px', top: 0, zIndex: -1 }}>
            <PDFPreview
              ref={previewRef}
              student={selectedStudent}
              records={filteredRecords}
              periodLabel={getPeriodLabel(reportConfig)}
              generatedDate={getGeneratedDate()}
            />
          </div>
        )}

        {!selectedStudent && (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: 'linear-gradient(135deg, #071544, #1A3580)' }}>
              <i className="ri-file-user-line text-white text-3xl"></i>
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-2">Selecciona un alumno</h3>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">
              Busca al alumno en el panel superior para ver su historial de asistencia y generar el reporte PDF con el membrete del colegio.
            </p>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
