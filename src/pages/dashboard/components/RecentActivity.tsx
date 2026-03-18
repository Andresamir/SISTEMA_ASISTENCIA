
import type { AttendanceRecord } from '../../../types';

interface RecentActivityProps {
  records: AttendanceRecord[];
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Presente': return 'bg-teal-100 text-teal-700';
    case 'Tardanza': return 'bg-amber-100 text-amber-700';
    case 'Falta': return 'bg-red-100 text-red-700';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'Presente': return 'ri-checkbox-circle-line';
    case 'Tardanza': return 'ri-time-line';
    case 'Falta': return 'ri-close-circle-line';
    default: return 'ri-question-line';
  }
};

export default function RecentActivity({ records }: RecentActivityProps) {
  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 h-full">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-gray-900">Actividad Reciente</h3>
        <p className="text-sm text-gray-500 mt-1">Últimos registros de asistencia</p>
      </div>

      {records.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mb-3">
            <i className="ri-inbox-line text-gray-300 text-2xl"></i>
          </div>
          <p className="text-sm text-gray-400">Sin actividad aún</p>
          <p className="text-xs text-gray-300 mt-1">Los registros aparecerán aquí</p>
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <div key={record.id} className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
              <div className={`w-10 h-10 ${getStatusColor(record.status)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                <i className={`${getStatusIcon(record.status)} text-lg`}></i>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{record.studentName}</p>
                <p className="text-xs text-gray-500 mt-0.5">{record.time} · {record.date} · {record.status}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
