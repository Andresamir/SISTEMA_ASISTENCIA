import { useState } from 'react';
import type { AttendanceRecord, Student } from '../../../types';

interface ReportTableProps {
  records: AttendanceRecord[];
  students?: Student[];
}

const STATUS_STYLES: Record<string, string> = {
  Presente: 'bg-green-100 text-green-700',
  Tardanza: 'bg-amber-100 text-amber-700',
  Falta: 'bg-red-100 text-red-700',
};

const STATUS_ICONS: Record<string, string> = {
  Presente: 'ri-checkbox-circle-line',
  Tardanza: 'ri-time-line',
  Falta: 'ri-close-circle-line',
};

const PAGE_SIZE = 15;

export default function ReportTable({ records, students = [] }: ReportTableProps) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const paginated = records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const getDNI = (studentId: string) => {
    const s = students.find((st) => st.id === studentId);
    return s?.dni || '—';
  };

  const getGradeSection = (studentId: string) => {
    const s = students.find((st) => st.id === studentId);
    if (!s) return '—';
    return `${s.grade}° ${s.section}`;
  };

  const getShift = (studentId: string) => {
    const s = students.find((st) => st.id === studentId);
    return s?.shift || '—';
  };

  if (records.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <i className="ri-file-search-line text-gray-400 text-3xl"></i>
        </div>
        <p className="text-sm font-semibold text-gray-500">No hay registros para los filtros seleccionados</p>
        <p className="text-xs text-gray-400 mt-1">Ajusta los filtros o selecciona otra fecha</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 flex items-center justify-center">
            <i className="ri-table-line text-teal-600 text-lg"></i>
          </div>
          <h3 className="text-sm font-bold text-gray-800">Detalle de Registros</h3>
        </div>
        <span className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full font-medium">
          {records.length} registro{records.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">#</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">DNI</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Alumno</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Grado</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Turno</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Fecha</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Hora</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Estado</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wide">Método</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {paginated.map((r, idx) => {
              const isAbsent = r.time === '--:--';
              const shift = getShift(r.studentId);
              return (
                <tr
                  key={r.id}
                  className={`transition-colors ${isAbsent ? 'bg-red-50/40 hover:bg-red-50' : 'hover:bg-gray-50'}`}
                >
                  <td className="px-4 py-3 text-xs text-gray-400 font-medium">
                    {(page - 1) * PAGE_SIZE + idx + 1}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-mono font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                      {getDNI(r.studentId)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${isAbsent ? 'bg-red-100' : 'bg-teal-100'}`}>
                        <span className={`text-xs font-bold ${isAbsent ? 'text-red-600' : 'text-teal-700'}`}>
                          {r.studentName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-sm font-medium text-gray-800 whitespace-nowrap">{r.studentName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                    {getGradeSection(r.studentId)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      shift === 'Mañana' ? 'bg-amber-50 text-amber-700' : shift === 'Tarde' ? 'bg-indigo-50 text-indigo-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      <i className={`${shift === 'Mañana' ? 'ri-sun-line' : shift === 'Tarde' ? 'ri-moon-line' : 'ri-question-line'} text-xs`}></i>
                      {shift}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                    {new Date(r.date + 'T00:00:00').toLocaleDateString('es-PE', {
                      day: '2-digit', month: 'short', year: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 font-mono">
                    {isAbsent ? <span className="text-red-400 text-xs">Sin registro</span> : r.time}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[r.status]}`}>
                      <i className={`${STATUS_ICONS[r.status]} text-xs`}></i>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {isAbsent ? (
                      <span className="text-xs text-gray-400">—</span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                        r.method === 'QR' ? 'bg-teal-50 text-teal-700' : 'bg-gray-100 text-gray-600'
                      }`}>
                        <i className={`${r.method === 'QR' ? 'ri-qr-code-line' : 'ri-edit-line'} text-xs`}></i>
                        {r.method}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
          <p className="text-xs text-gray-500">
            Página {page} de {totalPages}
          </p>
          <div className="flex gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap"
            >
              <i className="ri-arrow-left-s-line"></i> Anterior
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap"
            >
              Siguiente <i className="ri-arrow-right-s-line"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}