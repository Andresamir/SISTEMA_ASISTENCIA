import { useState, useMemo } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import ReportFilters, { type ReportFiltersState } from './components/ReportFilters';
import ReportSummaryCards from './components/ReportSummaryCards';
import ReportTable from './components/ReportTable';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { useStudentsStore } from '../../hooks/useStudentsStore';
import { useScheduleConfig } from '../../hooks/useScheduleConfig';
import type { AttendanceRecord } from '../../types';

function getLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

const today = getLocalDateString();

const defaultFilters: ReportFiltersState = {
  mode: 'daily',
  date: today,
  dateFrom: today,
  dateTo: today,
  grade: '',
  section: '',
  status: '',
  level: '',
  shift: '',
};

export default function Reports() {
  const { records } = useAttendanceStore();
  const { students } = useStudentsStore();
  const { config: scheduleConfig } = useScheduleConfig();
  const [filters, setFilters] = useState<ReportFiltersState>(defaultFilters);
  const [showFilters, setShowFilters] = useState(false);

  const activeStudents = students.filter((s) => s.status === 'Activo');

  const grades = useMemo(
    () => [...new Set(activeStudents.map((s) => s.grade))].sort(),
    [activeStudents]
  );
  const sections = useMemo(
    () => [...new Set(activeStudents.map((s) => s.section))].sort(),
    [activeStudents]
  );

  const studentsInFilter = useMemo(() => {
    return activeStudents.filter((s) => {
      if (filters.grade && s.grade !== filters.grade) return false;
      if (filters.section && s.section !== filters.section) return false;
      if (filters.level && s.level !== filters.level) return false;
      if (filters.shift && s.shift !== filters.shift) return false;
      return true;
    });
  }, [activeStudents, filters]);

  const filteredRecords = useMemo(() => {
    const todayStr = getLocalDateString();
    return records.filter((r) => {
      if (r.date > todayStr) return false;
      if (filters.mode === 'daily') {
        if (r.date !== filters.date) return false;
      } else {
        if (filters.dateFrom && r.date < filters.dateFrom) return false;
        const effectiveTo = filters.dateTo > todayStr ? todayStr : filters.dateTo;
        if (effectiveTo && r.date > effectiveTo) return false;
      }
      if (filters.status && r.status !== filters.status) return false;
      if (filters.grade || filters.section || filters.level || filters.shift) {
        const student = students.find((s) => s.id === r.studentId);
        if (!student) return false;
        if (filters.grade && student.grade !== filters.grade) return false;
        if (filters.section && student.section !== filters.section) return false;
        if (filters.level && student.level !== filters.level) return false;
        if (filters.shift && student.shift !== filters.shift) return false;
      }
      return true;
    });
  }, [records, filters, students]);

  const filtered = useMemo(() => {
    const todayStr = getLocalDateString();

    if (filters.mode !== 'daily') {
      return filteredRecords;
    }

    if (filters.date > todayStr) {
      return [];
    }

    const registeredIds = new Set(filteredRecords.map((r) => r.studentId));

    // Para días PASADOS: todos sin registro = Falta
    // Para HOY: solo marcar Falta si ya pasó la hora de cierre del turno del alumno
    const isToday = filters.date === todayStr;
    const currentTime = getCurrentTime();
    const currentMinutes = toMinutes(currentTime);

    const missingStudents = studentsInFilter.filter((s) => {
      if (registeredIds.has(s.id)) return false;

      if (!isToday) return true; // día pasado → siempre falta

      // Hoy: verificar si ya pasó la hora de cierre del turno del alumno
      const shiftConfig = s.shift === 'Mañana'
        ? scheduleConfig.morning
        : scheduleConfig.afternoon;

      const closeMinutes = toMinutes(shiftConfig.closeTime);
      return currentMinutes >= closeMinutes;
    });

    const faltaRecords: AttendanceRecord[] = missingStudents.map((s) => ({
      id: `absent-${s.id}-${filters.date}`,
      studentId: s.id,
      studentName: s.fullName,
      date: filters.date,
      time: '--:--',
      status: 'Falta' as const,
      method: 'Manual' as const,
      registeredBy: 'Sistema',
    }));

    if (filters.status === 'Falta') return faltaRecords;
    if (filters.status && filters.status !== 'Falta') return filteredRecords;

    return [...filteredRecords, ...faltaRecords].sort((a, b) =>
      a.studentName.localeCompare(b.studentName)
    );
  }, [filteredRecords, filters, studentsInFilter, scheduleConfig]);

  const presentes = filtered.filter((r) => r.status === 'Presente').length;
  const tardanzas = filtered.filter((r) => r.status === 'Tardanza').length;
  const faltasCount = filtered.filter((r) => r.status === 'Falta').length;

  const handleExport = () => {
    const dateLabel =
      filters.mode === 'daily'
        ? filters.date
        : `${filters.dateFrom}_${filters.dateTo}`;

    const rows = filtered.map((r, i) => {
      const student = students.find((s) => s.id === r.studentId);
      return {
        n: i + 1,
        dni: student?.dni || '',
        nombre: r.studentName,
        grado: student ? `${student.grade}° ${student.section}` : '',
        turno: student?.shift || '',
        fecha: r.date,
        hora: r.time === '--:--' ? 'Sin registro' : r.time,
        estado: r.status,
        metodo: r.time === '--:--' ? '—' : r.method,
        registradoPor: r.time === '--:--' ? 'Sistema' : r.registeredBy,
      };
    });

    const headers = ['N°', 'DNI', 'Alumno', 'Grado', 'Turno', 'Fecha', 'Hora', 'Estado', 'Método', 'Registrado por'];
    const csvRows = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.n,
          `"${r.dni}"`,
          `"${r.nombre}"`,
          `"${r.grado}"`,
          `"${r.turno}"`,
          r.fecha,
          r.hora,
          r.estado,
          r.metodo,
          `"${r.registradoPor}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_asistencia_${dateLabel}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MainLayout title="Informes" subtitle="Consulta y exporta reportes de asistencia por día o rango de fechas">
      <div className="space-y-4 md:space-y-6">

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <i className="ri-file-chart-2-line text-white text-xl"></i>
            </div>
            <div className="min-w-0">
              <h2 className="text-sm md:text-base font-bold text-gray-900 truncate">Reporte de Asistencia</h2>
              <p className="text-xs text-gray-500 truncate">Datos en tiempo real desde el sistema</p>
            </div>
          </div>
          <button
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            <div className="w-5 h-5 flex items-center justify-center">
              <i className="ri-download-2-line text-base"></i>
            </div>
            Exportar CSV
          </button>
        </div>

        <div className="lg:hidden">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <i className="ri-filter-3-line text-lg"></i>
              Filtros de búsqueda
            </span>
            <i className={`ri-arrow-${showFilters ? 'up' : 'down'}-s-line text-gray-400`}></i>
          </button>
        </div>

        <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <ReportFilters
            filters={filters}
            onChange={setFilters}
            grades={grades}
            sections={sections}
          />
        </div>

        {filters.mode === 'daily' && (
          <div className="bg-teal-50 border border-teal-200 rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
              <i className="ri-information-line text-teal-600 text-base"></i>
            </div>
            <p className="text-xs text-teal-800">
              Se muestran <strong>todos los alumnos</strong> del día seleccionado{filters.shift ? ` del turno ${filters.shift}` : ''}.
              Los que no tienen registro aparecen como <strong>Falta</strong>.
              Puedes exportar todo al CSV con el botón de arriba.
            </p>
          </div>
        )}

        <ReportSummaryCards
          total={filtered.length}
          presentes={presentes}
          tardanzas={tardanzas}
          faltas={faltasCount}
          totalStudents={studentsInFilter.length || activeStudents.length}
        />

        <ReportTable records={filtered} students={students} />

        {filtered.length === 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className="ri-lightbulb-line text-amber-600 text-base"></i>
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-800">No hay alumnos activos para mostrar</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Asegúrate de tener alumnos registrados como <strong>Activo</strong> en el módulo de Alumnos{filters.shift ? ` del turno ${filters.shift}` : ''}.
              </p>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}