import { forwardRef } from 'react';
import type { Student, AttendanceRecord } from '../../../types';

interface Props {
  student: Student;
  records: AttendanceRecord[];
  periodLabel: string;
  generatedDate: string;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; border: string; label: string; icon: string }> = {
  Presente:  { bg: '#DCFCE7', text: '#166534', border: '#86EFAC', label: 'Presente',  icon: '✓' },
  Tardanza:  { bg: '#FEF9C3', text: '#854D0E', border: '#FDE047', label: 'Tardanza',  icon: '⏱' },
  Falta:     { bg: '#FEE2E2', text: '#991B1B', border: '#FCA5A5', label: 'Falta',     icon: '✗' },
};

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTH_NAMES: Record<string, string> = {
  '01': 'Enero', '02': 'Febrero', '03': 'Marzo', '04': 'Abril',
  '05': 'Mayo',  '06': 'Junio',   '07': 'Julio', '08': 'Agosto',
  '09': 'Septiembre', '10': 'Octubre', '11': 'Noviembre', '12': 'Diciembre',
};

const formatDate = (dateStr: string) => {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

const getDayName = (dateStr: string) =>
  DAY_NAMES[new Date(dateStr + 'T12:00:00').getDay()];

const PDFPreview = forwardRef<HTMLDivElement, Props>(
  ({ student, records, periodLabel, generatedDate }, ref) => {
    const presentes  = records.filter((r) => r.status === 'Presente').length;
    const tardanzas  = records.filter((r) => r.status === 'Tardanza').length;
    const faltas     = records.filter((r) => r.status === 'Falta').length;
    const total      = records.length;
    const pctAsistencia = total > 0 ? Math.round(((presentes + tardanzas) / total) * 100) : 0;

    const sortedRecords = [...records].sort((a, b) => a.date.localeCompare(b.date));

    const pctColor = pctAsistencia >= 80 ? '#059669' : pctAsistencia >= 60 ? '#D97706' : '#DC2626';
    const pctGradient = pctAsistencia >= 80
      ? 'linear-gradient(90deg,#059669,#10B981)'
      : pctAsistencia >= 60
      ? 'linear-gradient(90deg,#D97706,#F59E0B)'
      : 'linear-gradient(90deg,#DC2626,#EF4444)';

    return (
      <div
        ref={ref}
        id="pdf-content"
        style={{
          width: '794px',
          minHeight: '1123px',
          background: '#ffffff',
          fontFamily: "'Segoe UI', Arial, sans-serif",
          fontSize: '12px',
          color: '#1a1a1a',
          padding: '0',
          boxSizing: 'border-box',
        }}
      >
        {/* ══════════════ ENCABEZADO ══════════════ */}
        <div style={{
          background: 'linear-gradient(135deg, #071544 0%, #0A1F5C 60%, #1A3580 100%)',
          padding: '24px 32px',
          borderBottom: '4px solid #D4A017',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <img
              src="https://public.readdy.ai/ai/img_res/0dd450a8-8882-47db-b039-466e489cfbcd.png"
              alt="Logo"
              style={{ width: '72px', height: '72px', objectFit: 'contain' }}
            />
            <div style={{ flex: 1 }}>
              <p style={{ color: '#F0C040', fontSize: '11px', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase', margin: 0 }}>
                Institución Educativa Privada
              </p>
              <h1 style={{ color: '#ffffff', fontSize: '22px', fontWeight: 800, margin: '4px 0 2px' }}>
                &quot;Blas Pascal&quot;
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '11px', margin: 0 }}>
                Sistema de Control de Asistencia Escolar
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{
                background: 'rgba(212,160,23,0.2)',
                border: '1px solid #D4A017',
                borderRadius: '8px',
                padding: '10px 16px',
              }}>
                <p style={{ color: '#F0C040', fontSize: '10px', fontWeight: 600, margin: '0 0 2px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Reporte de Asistencia
                </p>
                <p style={{ color: '#ffffff', fontSize: '13px', fontWeight: 700, margin: 0 }}>{periodLabel}</p>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '10px', margin: '4px 0 0' }}>
                  Generado: {generatedDate}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════ DATOS DEL ALUMNO ══════════════ */}
        <div style={{ padding: '20px 32px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'stretch' }}>
            {/* Avatar + nombre + DNI destacado */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '14px',
              background: 'linear-gradient(135deg, #071544, #1A3580)',
              borderRadius: '12px', padding: '16px 20px',
              flex: '0 0 auto', minWidth: '260px',
            }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '50%',
                background: 'rgba(212,160,23,0.25)', border: '2px solid #D4A017',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '24px', fontWeight: 800, color: '#F0C040', flexShrink: 0,
              }}>
                {student.fullName.charAt(0)}
              </div>
              <div>
                <p style={{ color: '#F0C040', fontSize: '9px', fontWeight: 600, margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '1px' }}>Alumno</p>
                <p style={{ color: '#ffffff', fontSize: '14px', fontWeight: 800, margin: '0 0 6px', lineHeight: 1.2 }}>{student.fullName}</p>
                {/* DNI destacado */}
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  background: 'rgba(212,160,23,0.3)', border: '1px solid #D4A017',
                  borderRadius: '6px', padding: '3px 10px',
                }}>
                  <span style={{ color: '#F0C040', fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>DNI:</span>
                  <span style={{ color: '#ffffff', fontSize: '13px', fontWeight: 800, letterSpacing: '1.5px' }}>{student.dni}</span>
                </div>
              </div>
            </div>

            {/* Info grid */}
            <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              {[
                { label: 'Nivel',            value: student.level },
                { label: 'Grado',            value: student.grade },
                { label: 'Sección',          value: `"${student.section}"` },
                { label: 'Tutor / Apoderado',value: student.tutorName },
                { label: 'Telegram Tutor',   value: student.tutorTelegram },
                { label: 'Estado',           value: student.status },
              ].map((item) => (
                <div key={item.label} style={{
                  background: '#ffffff', border: '1px solid #E2E8F0',
                  borderRadius: '8px', padding: '9px 11px',
                }}>
                  <p style={{ color: '#64748B', fontSize: '9px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px', margin: '0 0 3px' }}>
                    {item.label}
                  </p>
                  <p style={{ color: '#0F172A', fontSize: '11px', fontWeight: 700, margin: 0 }}>{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ══════════════ RESUMEN ESTADÍSTICO ══════════════ */}
        <div style={{ padding: '18px 32px', borderBottom: '1px solid #E2E8F0' }}>
          <p style={{ fontSize: '10px', fontWeight: 700, color: '#071544', textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 12px', borderLeft: '3px solid #D4A017', paddingLeft: '10px' }}>
            Resumen General del Período
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px', marginBottom: '14px' }}>
            {[
              { label: 'Total Días',    value: total,           color: '#071544', bg: '#EEF2FF', icon: '📅' },
              { label: 'Presente',      value: presentes,       color: '#059669', bg: '#ECFDF5', icon: '✓' },
              { label: 'Tardanza',      value: tardanzas,       color: '#D97706', bg: '#FFFBEB', icon: '⏱' },
              { label: 'Falta',         value: faltas,          color: '#DC2626', bg: '#FEF2F2', icon: '✗' },
              { label: '% Asistencia',  value: `${pctAsistencia}%`, color: pctColor, bg: '#F8FAFC', icon: '📊' },
            ].map((stat) => (
              <div key={stat.label} style={{
                background: stat.bg, borderRadius: '10px', padding: '12px 10px',
                textAlign: 'center', border: `1px solid ${stat.color}30`,
              }}>
                <p style={{ fontSize: '18px', margin: '0 0 2px' }}>{stat.icon}</p>
                <p style={{ fontSize: '20px', fontWeight: 800, color: stat.color, margin: '0 0 3px' }}>{stat.value}</p>
                <p style={{ fontSize: '9px', color: '#64748B', fontWeight: 600, margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Barra de progreso */}
          <div style={{ background: '#F1F5F9', borderRadius: '8px', padding: '10px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <span style={{ fontSize: '10px', fontWeight: 600, color: '#475569' }}>Porcentaje de Asistencia Global</span>
              <span style={{ fontSize: '10px', fontWeight: 700, color: pctColor }}>{pctAsistencia}%</span>
            </div>
            <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pctAsistencia}%`, background: pctGradient, borderRadius: '4px' }}></div>
            </div>
            <div style={{ display: 'flex', gap: '16px', marginTop: '7px' }}>
              {[
                { color: '#059669', label: `Presente: ${presentes} días` },
                { color: '#D97706', label: `Tardanza: ${tardanzas} días` },
                { color: '#DC2626', label: `Falta: ${faltas} días` },
              ].map((item) => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color, flexShrink: 0 }}></div>
                  <span style={{ fontSize: '10px', color: '#64748B' }}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ══════════════ TABLA DETALLE COMPLETO ══════════════ */}
        <div style={{ padding: '18px 32px 32px' }}>
          <p style={{ fontSize: '10px', fontWeight: 700, color: '#071544', textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 14px', borderLeft: '3px solid #D4A017', paddingLeft: '10px' }}>
            Detalle Completo de Asistencia — {sortedRecords.length} registros
          </p>

          {sortedRecords.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', background: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1' }}>
              <p style={{ color: '#94A3B8', fontSize: '13px', margin: 0 }}>No hay registros de asistencia en este período</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', border: '1px solid #E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
              <thead>
                <tr style={{ background: 'linear-gradient(135deg, #071544, #1A3580)' }}>
                  {[
                    { label: 'N°',        w: '32px' },
                    { label: 'DNI',       w: '72px' },
                    { label: 'Apellidos y Nombres', w: 'auto' },
                    { label: 'Fecha',     w: '72px' },
                    { label: 'Día',       w: '72px' },
                    { label: 'Hora',      w: '60px' },
                    { label: 'Estado',    w: '80px' },
                    { label: 'Método',    w: '60px' },
                  ].map((h) => (
                    <th key={h.label} style={{
                      padding: '10px 8px',
                      textAlign: 'left',
                      color: '#F0C040',
                      fontWeight: 700,
                      fontSize: '9px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.8px',
                      borderBottom: '2px solid #D4A017',
                      width: h.w,
                    }}>
                      {h.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedRecords.map((record, idx) => {
                  const sc = STATUS_STYLES[record.status] ?? { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1', label: record.status, icon: '-' };
                  const dayName = getDayName(record.date);
                  const isWeekend = dayName === 'Sábado' || dayName === 'Domingo';
                  const rowBg = isWeekend ? '#FFFBEB' : idx % 2 === 0 ? '#ffffff' : '#F8FAFC';

                  return (
                    <tr key={record.id} style={{ background: rowBg, borderBottom: '1px solid #F1F5F9' }}>
                      {/* N° */}
                      <td style={{ padding: '9px 8px', color: '#94A3B8', fontWeight: 700, fontSize: '10px', textAlign: 'center' }}>
                        {idx + 1}
                      </td>

                      {/* DNI */}
                      <td style={{ padding: '9px 8px' }}>
                        <div style={{
                          display: 'inline-block',
                          background: '#EEF2FF',
                          border: '1px solid #C7D2FE',
                          borderRadius: '5px',
                          padding: '3px 7px',
                          fontWeight: 800,
                          fontSize: '10px',
                          color: '#071544',
                          letterSpacing: '0.8px',
                        }}>
                          {student.dni}
                        </div>
                      </td>

                      {/* Apellidos y Nombres */}
                      <td style={{ padding: '9px 8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{
                            width: '26px', height: '26px', borderRadius: '50%',
                            background: 'linear-gradient(135deg, #071544, #1A3580)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                          }}>
                            <span style={{ fontSize: '10px', fontWeight: 800, color: '#F0C040' }}>
                              {student.fullName.charAt(0)}
                            </span>
                          </div>
                          <span style={{ color: '#0F172A', fontWeight: 700, fontSize: '11px' }}>{student.fullName}</span>
                        </div>
                      </td>

                      {/* Fecha */}
                      <td style={{ padding: '9px 8px' }}>
                        <span style={{ color: '#0F172A', fontWeight: 700, fontSize: '11px' }}>{formatDate(record.date)}</span>
                      </td>

                      {/* Día */}
                      <td style={{ padding: '9px 8px' }}>
                        <div style={{
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          background: isWeekend ? '#FEF9C3' : 'linear-gradient(135deg,#071544,#1A3580)',
                          borderRadius: '5px', padding: '3px 7px',
                        }}>
                          <span style={{ fontSize: '9px', fontWeight: 800, color: isWeekend ? '#854D0E' : '#F0C040' }}>
                            {dayName.substring(0, 3).toUpperCase()}
                          </span>
                        </div>
                      </td>

                      {/* Hora */}
                      <td style={{ padding: '9px 8px' }}>
                        <span style={{
                          color: record.status === 'Falta' ? '#94A3B8' : '#071544',
                          fontWeight: 700, fontSize: '11px', letterSpacing: '0.5px',
                        }}>
                          {record.status === 'Falta' ? '—' : record.time}
                        </span>
                      </td>

                      {/* Estado */}
                      <td style={{ padding: '9px 8px' }}>
                        <div style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          background: sc.bg, border: `1px solid ${sc.border}`,
                          borderRadius: '20px', padding: '3px 8px',
                        }}>
                          <span style={{ fontSize: '10px', fontWeight: 800, color: sc.text }}>{sc.icon}</span>
                          <span style={{ fontWeight: 700, fontSize: '9px', color: sc.text }}>{sc.label}</span>
                        </div>
                      </td>

                      {/* Método */}
                      <td style={{ padding: '9px 8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '11px' }}>{record.method === 'QR' ? '📱' : '✏️'}</span>
                          <span style={{ color: '#475569', fontSize: '9px', fontWeight: 600 }}>{record.method}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* ── PIE DE TABLA RESUMEN FINAL ── */}
              <tfoot>
                <tr style={{ background: 'linear-gradient(135deg, #071544, #0A1F5C)', borderTop: '2px solid #D4A017' }}>
                  <td colSpan={2} style={{ padding: '10px 8px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 800, color: '#F0C040', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                      TOTALES
                    </span>
                  </td>
                  <td colSpan={2} style={{ padding: '10px 8px' }}>
                    <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>
                      {total} días registrados
                    </span>
                  </td>
                  <td colSpan={2} style={{ padding: '10px 8px' }}>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 700, color: '#86EFAC' }}>P: {presentes}</span>
                      <span style={{ fontSize: '10px', fontWeight: 700, color: '#FDE047' }}>T: {tardanzas}</span>
                      <span style={{ fontSize: '10px', fontWeight: 700, color: '#FCA5A5' }}>F: {faltas}</span>
                    </div>
                  </td>
                  <td colSpan={2} style={{ padding: '10px 8px', textAlign: 'right' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: pctAsistencia >= 80 ? '#86EFAC' : pctAsistencia >= 60 ? '#FDE047' : '#FCA5A5' }}>
                      {pctAsistencia}% Asistencia
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        {/* ══════════════ PIE DE PÁGINA ══════════════ */}
        <div style={{
          background: 'linear-gradient(135deg, #071544 0%, #0A1F5C 100%)',
          borderTop: '3px solid #D4A017',
          padding: '14px 32px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '10px', margin: 0 }}>
            I.E.P. &quot;Blas Pascal&quot; · Sistema de Control de Asistencia
          </p>
          <p style={{ color: '#F0C040', fontSize: '10px', fontWeight: 600, margin: 0 }}>
            Documento generado el {generatedDate}
          </p>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '10px', margin: 0 }}>
            Documento oficial — No requiere firma
          </p>
        </div>
      </div>
    );
  }
);

PDFPreview.displayName = 'PDFPreview';
export default PDFPreview;
