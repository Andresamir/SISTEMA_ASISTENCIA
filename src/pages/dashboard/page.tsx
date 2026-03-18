import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../../components/layout/MainLayout';
import StatsCard from './components/StatsCard';
import AttendanceChart from './components/AttendanceChart';
import RecentActivity from './components/RecentActivity';
import { useStudentsStore } from '../../hooks/useStudentsStore';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { useScheduleConfig } from '../../hooks/useScheduleConfig';

function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function getLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

/** Retorna todos los días hábiles (lun-vie) desde el 1 del mes hasta hoy (inclusive) */
function getWorkingDaysThisMonth(): string[] {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const days: string[] = [];
  for (let d = 1; d <= today.getDate(); d++) {
    const date = new Date(year, month, d);
    const dow = date.getDay();
    if (dow !== 0 && dow !== 6) {
      const y = date.getFullYear();
      const mo = String(date.getMonth() + 1).padStart(2, '0');
      const dy = String(date.getDate()).padStart(2, '0');
      days.push(`${y}-${mo}-${dy}`);
    }
  }
  return days;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { students } = useStudentsStore();
  const { records, getTodayRecords } = useAttendanceStore();
  const { config: scheduleConfig } = useScheduleConfig();

  const activeStudents = students.filter(s => s.status === 'Activo');
  const totalStudents = activeStudents.length;
  const todayRecords = getTodayRecords();

  const currentTime = getCurrentTime();
  const todayStr = getLocalDateString();

  // Usar turno mañana como referencia principal del dashboard
  const morningConfig = scheduleConfig?.morning;
  const afternoonConfig = scheduleConfig?.afternoon;

  const punctualityLimit = morningConfig?.punctualityLimit ?? '07:40';
  const closeTime = morningConfig?.closeTime ?? '07:41';
  const afternoonPunctualityLimit = afternoonConfig?.punctualityLimit ?? '13:10';
  const afternoonCloseTime = afternoonConfig?.closeTime ?? '13:11';

  const currentMinutes = toMinutes(currentTime);
  const tolerancePassed =
    (currentMinutes > toMinutes(punctualityLimit) && currentMinutes < toMinutes('12:00')) ||
    (currentMinutes > toMinutes(afternoonPunctualityLimit));
  const closePassed =
    (currentMinutes > toMinutes(closeTime) && currentMinutes < toMinutes('12:00')) ||
    (currentMinutes > toMinutes(afternoonCloseTime));

  // Días hábiles del mes hasta hoy
  const workingDays = useMemo(() => getWorkingDaysThisMonth(), []);
  const totalWorkingDays = workingDays.length;

  // ── Conteos de HOY ──
  const presentToday = todayRecords.filter(a => a.status === 'Presente').length;
  const lateToday = todayRecords.filter(a => a.status === 'Tardanza').length;
  const faltasRegistradas = todayRecords.filter(a => a.status === 'Falta').length;

  // Solo contar "sin registro" como falta si ya pasó la hora de cierre del turno del alumno
  const sinRegistroComoFalta = activeStudents.filter(s => {
    if (todayRecords.some(r => r.studentId === s.id)) return false;
    const shiftCfg = s.shift === 'Mañana' ? morningConfig : afternoonConfig;
    const closeT = shiftCfg?.closeTime ?? (s.shift === 'Mañana' ? '08:00' : '13:30');
    return currentMinutes >= toMinutes(closeT);
  }).length;

  const sinRegistro = activeStudents.filter(
    s => !todayRecords.some(r => r.studentId === s.id)
  ).length;

  const absentToday = faltasRegistradas + sinRegistroComoFalta;

  // ── Porcentajes mensuales (sobre días hábiles × total alumnos) ──
  const monthlyStats = useMemo(() => {
    if (totalStudents === 0 || totalWorkingDays === 0) {
      return { presentePct: 0, tardanzaPct: 0, faltaPct: 0 };
    }

    let totalPresentes = 0;
    let totalTardanzas = 0;
    let totalFaltas = 0;

    workingDays.forEach(date => {
      const dayRecords = records.filter(r => r.date === date);
      const isToday = date === todayStr;

      totalPresentes += dayRecords.filter(r => r.status === 'Presente').length;
      totalTardanzas += dayRecords.filter(r => r.status === 'Tardanza').length;

      const faltasReg = dayRecords.filter(r => r.status === 'Falta').length;

      if (!isToday) {
        // Días pasados: sin registro = falta
        const sinReg = activeStudents.filter(
          s => !dayRecords.some(r => r.studentId === s.id)
        ).length;
        totalFaltas += faltasReg + sinReg;
      } else {
        // Hoy: solo contar falta si ya pasó la hora de cierre del turno del alumno
        const sinRegFalta = activeStudents.filter(s => {
          if (dayRecords.some(r => r.studentId === s.id)) return false;
          const shiftCfg = s.shift === 'Mañana' ? morningConfig : afternoonConfig;
          const closeT = shiftCfg?.closeTime ?? (s.shift === 'Mañana' ? '08:00' : '13:30');
          return currentMinutes >= toMinutes(closeT);
        }).length;
        totalFaltas += faltasReg + sinRegFalta;
      }
    });

    const base = totalStudents * totalWorkingDays;
    return {
      presentePct: Math.round((totalPresentes / base) * 100),
      tardanzaPct: Math.round((totalTardanzas / base) * 100),
      faltaPct: Math.round((totalFaltas / base) * 100),
    };
  }, [workingDays, records, activeStudents, totalStudents, totalWorkingDays, morningConfig, afternoonConfig, currentMinutes, todayStr]);

  // Porcentaje de asistencia de hoy (para el subtítulo de "Presentes Hoy")
  const attendancePercentageToday = totalStudents > 0
    ? Math.round(((presentToday + lateToday) / totalStudents) * 100)
    : 0;

  // ── Gráfico últimos 7 días ──
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const y = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const dy = String(d.getDate()).padStart(2, '0');
    return `${y}-${mo}-${dy}`;
  });

  const chartData = last7Days.map(date => {
    const dayRecords = records.filter(r => r.date === date);
    const isToday = date === todayStr;
    const [y, mo, dy] = date.split('-').map(Number);
    const dayLabel = new Date(y, mo - 1, dy).toLocaleDateString('es-PE', { weekday: 'short' });

    const dayFaltasRegistradas = dayRecords.filter(r => r.status === 'Falta').length;

    let dayFaltasSinReg: number;
    if (!isToday) {
      dayFaltasSinReg = Math.max(0, activeStudents.length - dayRecords.length);
    } else {
      dayFaltasSinReg = activeStudents.filter(s => {
        if (dayRecords.some(r => r.studentId === s.id)) return false;
        const shiftCfg = s.shift === 'Mañana' ? morningConfig : afternoonConfig;
        const closeT = shiftCfg?.closeTime ?? (s.shift === 'Mañana' ? '08:00' : '13:30');
        return currentMinutes >= toMinutes(closeT);
      }).length;
    }

    return {
      day: dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1),
      presentes: dayRecords.filter(r => r.status === 'Presente').length,
      tardanzas: dayRecords.filter(r => r.status === 'Tardanza').length,
      faltas: dayFaltasRegistradas + dayFaltasSinReg,
    };
  });

  const recentRecords = [...records]
    .sort((a, b) => new Date(b.date + 'T' + b.time).getTime() - new Date(a.date + 'T' + a.time).getTime())
    .slice(0, 6);

  // ── Resumen por grado (hoy) ──
  const gradesSummary = useMemo(() => {
    const grades = [...new Set(activeStudents.map(s => s.grade))].sort();
    return grades.map(grade => {
      const gradeStudents = activeStudents.filter(s => s.grade === grade);
      const gradeToday = todayRecords.filter(r =>
        gradeStudents.some(s => s.id === r.studentId)
      );
      const present = gradeToday.filter(r => r.status === 'Presente').length;
      const late = gradeToday.filter(r => r.status === 'Tardanza').length;
      const faltasReg = gradeToday.filter(r => r.status === 'Falta').length;
      const sinRegFalta = gradeStudents.filter(s => {
        if (gradeToday.some(r => r.studentId === s.id)) return false;
        const shiftCfg = s.shift === 'Mañana' ? morningConfig : afternoonConfig;
        const closeT = shiftCfg?.closeTime ?? (s.shift === 'Mañana' ? '08:00' : '13:30');
        return currentMinutes >= toMinutes(closeT);
      }).length;
      const absent = faltasReg + sinRegFalta;
      const pct = gradeStudents.length > 0
        ? Math.round(((present + late) / gradeStudents.length) * 100)
        : 0;
      return { grade, total: gradeStudents.length, present, late, absent, pct };
    });
  }, [activeStudents, todayRecords, morningConfig, afternoonConfig, currentMinutes]);

  const stats = [
    {
      title: 'Total Alumnos',
      value: totalStudents.toString(),
      icon: 'ri-user-line',
      iconBg: 'linear-gradient(135deg, #0A1F5C, #1A3580)',
      trend: totalStudents === 0 ? 'Sin alumnos' : `${totalStudents} activos`,
      trendColor: '#1A3580'
    },
    {
      title: 'Presentes Hoy',
      value: presentToday.toString(),
      icon: 'ri-checkbox-circle-line',
      iconBg: 'linear-gradient(135deg, #1a7a4a, #22a05a)',
      trend: totalWorkingDays > 0
        ? `${monthlyStats.presentePct}% del mes (${totalWorkingDays} días hábiles)`
        : 'Sin días hábiles aún',
      trendColor: '#1a7a4a'
    },
    {
      title: 'Tardanzas',
      value: lateToday.toString(),
      icon: 'ri-time-line',
      iconBg: 'linear-gradient(135deg, #A87C10, #D4A017)',
      trend: totalWorkingDays > 0
        ? `${monthlyStats.tardanzaPct}% del mes (${totalWorkingDays} días hábiles)`
        : 'Sin días hábiles aún',
      trendColor: '#A87C10'
    },
    {
      title: 'Faltas',
      value: absentToday.toString(),
      icon: 'ri-close-circle-line',
      iconBg: 'linear-gradient(135deg, #922B21, #C0392B)',
      trend: totalWorkingDays > 0
        ? `${monthlyStats.faltaPct}% del mes (${totalWorkingDays} días hábiles)`
        : (tolerancePassed ? `Tolerancia: ${punctualityLimit}` : `Hasta ${punctualityLimit}`),
      trendColor: '#C0392B'
    }
  ];

  const quickLinks = [
    { label: 'Registrar Asistencia', icon: 'ri-qr-scan-2-line', color: 'bg-teal-500', path: '/attendance' },
    { label: 'Ver Alumnos', icon: 'ri-group-line', color: 'bg-indigo-500', path: '/students' },
    { label: 'Informes', icon: 'ri-file-chart-2-line', color: 'bg-amber-500', path: '/reports' },
    { label: 'Informe Individual', icon: 'ri-user-search-line', color: 'bg-rose-500', path: '/student-report' },
  ];

  return (
    <MainLayout title="Dashboard" subtitle="Resumen general del sistema de asistencia">
      <div className="space-y-6">

        {/* Banner institucional */}
        <div className="rounded-xl overflow-hidden shadow-sm" style={{ background: 'linear-gradient(135deg, #071544 0%, #0A1F5C 50%, #1A3580 100%)' }}>
          <div className="flex items-center gap-4 md:gap-6 px-4 md:px-8 py-4 md:py-5">
            <img
              src="https://public.readdy.ai/ai/img_res/0dd450a8-8882-47db-b039-466e489cfbcd.png"
              alt="Logo Blas Pascal"
              className="w-12 h-12 md:w-16 md:h-16 object-contain drop-shadow-lg flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <h2 className="text-base md:text-lg font-bold text-white truncate">I.E.P. "Blas Pascal"</h2>
              <p className="text-xs md:text-sm mt-0.5 truncate" style={{ color: '#F0C040' }}>Sistema de Control de Asistencia Escolar</p>
              <p className="text-xs text-white/60 mt-1 hidden sm:block">Autorizado por R.D.R.-ME-4940-1416</p>
            </div>
            <div className="text-right hidden md:block flex-shrink-0">
              <p className="text-xs text-white/60">Año Escolar</p>
              <p className="text-2xl font-bold" style={{ color: '#F0C040' }}>{new Date().getFullYear()}</p>
            </div>
          </div>
          <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, #D4A017, #F0C040, #C0392B, #D4A017)' }}></div>
        </div>

        {/* Aviso si no hay alumnos */}
        {totalStudents === 0 && (
          <div className="rounded-xl p-4 flex items-start gap-3" style={{ background: '#EEF2FF', border: '1px solid #C7D2FE' }}>
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <i className="ri-information-line text-xl" style={{ color: '#0A1F5C' }}></i>
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: '#0A1F5C' }}>Sistema listo para comenzar</p>
              <p className="text-xs mt-0.5" style={{ color: '#1A3580' }}>
                Ve a <strong>Alumnos</strong> y registra el primer estudiante. El dashboard se actualizará automáticamente.
              </p>
            </div>
          </div>
        )}

        {/* Aviso de tolerancia pasada */}
        {tolerancePassed && !closePassed && totalStudents > 0 && sinRegistro > 0 && (
          <div className="rounded-xl p-4 flex items-start gap-3 bg-red-50 border border-red-200">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <i className="ri-alarm-warning-line text-red-500 text-xl"></i>
            </div>
            <div>
              <p className="text-sm font-semibold text-red-800">
                ⏰ Hora de tolerancia superada — Faltas automáticas activas
              </p>
              <p className="text-xs mt-0.5 text-red-700">
                Mañana: Tolerancia hasta <strong>{punctualityLimit}</strong> · Tarde: Tolerancia hasta <strong>{afternoonPunctualityLimit}</strong>
              </p>
              <p className="text-xs mt-1 text-red-700">
                <strong>{sinRegistro} alumno{sinRegistro !== 1 ? 's' : ''}</strong> sin registrar están siendo contados como <strong>Falta</strong> automáticamente.
                Puedes registrarlos manualmente en <a href="/attendance" className="underline font-semibold">Control de Asistencia</a>.
              </p>
            </div>
          </div>
        )}

        {/* Aviso cuando ya pasó el cierre (todos marcados como falta) */}
        {closePassed && totalStudents > 0 && sinRegistro > 0 && (
          <div className="rounded-xl p-4 flex items-start gap-3 bg-red-50 border border-red-200">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <i className="ri-close-circle-line text-red-500 text-xl"></i>
            </div>
            <div>
              <p className="text-sm font-semibold text-red-800">
                Registro cerrado — Faltas automáticas aplicadas
              </p>
              <p className="text-xs mt-0.5 text-red-700">
                Mañana: cierre a las <strong>{closeTime}</strong> · Tarde: cierre a las <strong>{afternoonCloseTime}</strong>.
                Todos los alumnos sin registro fueron marcados como <strong>Falta</strong>.
                {sinRegistro > 0 && ` (${sinRegistro} alumno${sinRegistro !== 1 ? 's' : ''} afectado${sinRegistro !== 1 ? 's' : ''})`}
              </p>
            </div>
          </div>
        )}

        {/* Indicador de días hábiles del mes */}
        {totalStudents > 0 && (
          <div className="rounded-xl px-5 py-3 flex items-center gap-3 bg-white border border-gray-200">
            <div className="w-7 h-7 flex items-center justify-center flex-shrink-0">
              <i className="ri-calendar-check-line text-teal-600 text-lg"></i>
            </div>
            <p className="text-xs text-gray-600">
              <span className="font-bold text-gray-800">Mes actual:</span>{' '}
              <span className="font-semibold text-teal-700">{totalWorkingDays} día{totalWorkingDays !== 1 ? 's' : ''} hábil{totalWorkingDays !== 1 ? 'es' : ''}</span> transcurrido{totalWorkingDays !== 1 ? 's' : ''} —
              los porcentajes de Presente, Tardanza y Falta se calculan sobre el total de días hábiles del mes.
            </p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {stats.map((stat, index) => (
            <StatsCard key={index} {...stat} />
          ))}
        </div>

        {/* Accesos Rápidos */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 flex items-center justify-center">
              <i className="ri-flashlight-line text-amber-500 text-lg"></i>
            </div>
            <h3 className="text-sm font-bold text-gray-800">Accesos Rápidos</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickLinks.map((link) => (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-gray-300 hover:shadow-sm transition-all cursor-pointer bg-gray-50 hover:bg-white"
              >
                <div className={`w-11 h-11 ${link.color} rounded-xl flex items-center justify-center`}>
                  <i className={`${link.icon} text-white text-xl`}></i>
                </div>
                <span className="text-xs font-semibold text-gray-700 text-center leading-tight">{link.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Resumen por Grado */}
        {gradesSummary.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 flex items-center justify-center">
                  <i className="ri-bar-chart-grouped-line text-teal-600 text-lg"></i>
                </div>
                <h3 className="text-sm font-bold text-gray-800">Asistencia por Grado — Hoy</h3>
              </div>
              {tolerancePassed && (
                <span className="text-xs text-red-600 font-medium bg-red-50 px-2 py-1 rounded-full flex items-center gap-1">
                  <i className="ri-alarm-warning-line"></i>
                  Faltas automáticas activas
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Grado</th>
                    <th className="text-center px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Total</th>
                    <th className="text-center px-4 py-3 text-xs font-bold text-green-600 uppercase tracking-wide">Presentes</th>
                    <th className="text-center px-4 py-3 text-xs font-bold text-amber-600 uppercase tracking-wide">Tardanzas</th>
                    <th className="text-center px-4 py-3 text-xs font-bold text-red-600 uppercase tracking-wide">Faltas</th>
                    <th className="text-left px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Asistencia Hoy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {gradesSummary.map((g) => (
                    <tr key={g.grade} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3">
                        <span className="text-sm font-bold text-gray-800">{g.grade}° Grado</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-sm font-semibold text-gray-600">{g.total}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-block min-w-[2rem] text-sm font-bold text-green-700 bg-green-100 rounded-full px-2 py-0.5">{g.present}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-block min-w-[2rem] text-sm font-bold text-amber-700 bg-amber-100 rounded-full px-2 py-0.5">{g.late}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-block min-w-[2rem] text-sm font-bold text-red-700 bg-red-100 rounded-full px-2 py-0.5">{g.absent}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2 min-w-[80px]">
                            <div
                              className="h-2 rounded-full transition-all"
                              style={{
                                width: `${g.pct}%`,
                                background: g.pct >= 80 ? '#22a05a' : g.pct >= 60 ? '#D4A017' : '#C0392B'
                              }}
                            />
                          </div>
                          <span className="text-xs font-bold text-gray-700 w-10 text-right">{g.pct}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Gráfico y actividad */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <AttendanceChart data={chartData} />
          </div>
          <div>
            <RecentActivity records={recentRecords} />
          </div>
        </div>

      </div>
    </MainLayout>
  );
}
