import { useState } from 'react';
import type { AttendanceRecord } from '../../../types/index';

interface EditAttendanceModalProps {
  record: AttendanceRecord;
  onClose: () => void;
  onSubmit: (recordId: string, newStatus: 'Presente' | 'Tardanza' | 'Falta') => void;
}

export default function EditAttendanceModal({ record, onClose, onSubmit }: EditAttendanceModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<'Presente' | 'Tardanza' | 'Falta'>(record.status);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(record.id, selectedStatus);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Editar Registro de Asistencia</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Información del alumno */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-teal-600 rounded-full flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
                {record.studentName.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-gray-900">{record.studentName}</p>
                <p className="text-xs text-gray-500 mt-1">
                  <i className="ri-calendar-line mr-1"></i>
                  {record.date} • {record.time}
                </p>
              </div>
            </div>
          </div>

          {/* Estado actual */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estado Actual
            </label>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                record.status === 'Presente' ? 'bg-green-100 text-green-700' :
                record.status === 'Tardanza' ? 'bg-yellow-100 text-yellow-700' :
                'bg-red-100 text-red-700'
              }`}>
                {record.status}
              </span>
              <span className="text-gray-400">→</span>
              <span className="text-gray-500">Cambiar a:</span>
            </div>
          </div>

          {/* Selector de nuevo estado */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nuevo Estado
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedStatus('Presente')}
                className={`px-4 py-3 rounded-lg border-2 transition-all cursor-pointer whitespace-nowrap ${
                  selectedStatus === 'Presente'
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-green-300'
                }`}
              >
                <i className="ri-checkbox-circle-line text-lg block mb-1"></i>
                <span className="text-xs font-medium">Presente</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus('Tardanza')}
                className={`px-4 py-3 rounded-lg border-2 transition-all cursor-pointer whitespace-nowrap ${
                  selectedStatus === 'Tardanza'
                    ? 'border-yellow-500 bg-yellow-50 text-yellow-700'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-yellow-300'
                }`}
              >
                <i className="ri-time-line text-lg block mb-1"></i>
                <span className="text-xs font-medium">Tardanza</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatus('Falta')}
                className={`px-4 py-3 rounded-lg border-2 transition-all cursor-pointer whitespace-nowrap ${
                  selectedStatus === 'Falta'
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-red-300'
                }`}
              >
                <i className="ri-close-circle-line text-lg block mb-1"></i>
                <span className="text-xs font-medium">Falta</span>
              </button>
            </div>
          </div>

          {/* Nota informativa */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <i className="ri-information-line text-blue-500 text-lg flex-shrink-0 mt-0.5"></i>
              <p className="text-xs text-blue-700">
                Esta acción modificará el registro de asistencia. El cambio quedará registrado en el historial.
              </p>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer font-medium whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={selectedStatus === record.status}
              className="flex-1 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors cursor-pointer font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}