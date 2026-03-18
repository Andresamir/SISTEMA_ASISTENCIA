import { useState } from 'react';
import type { Student } from '../../../types/index';

interface ManualAttendanceModalProps {
  students: Student[];
  onClose: () => void;
  onSubmit: (studentId: string, status: 'Presente' | 'Tardanza' | 'Falta') => void;
  existingRecords: Array<{ studentId: string; date: string; status: string }>;
}

export default function ManualAttendanceModal({ students, onClose, onSubmit, existingRecords }: ManualAttendanceModalProps) {
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'Presente' | 'Tardanza' | 'Falta'>('Presente');
  const [searchTerm, setSearchTerm] = useState('');

  const today = new Date().toISOString().split('T')[0];

  // Filtrar alumnos que ya tienen registro hoy
  const studentsWithoutRecord = students.filter(student => {
    const hasRecordToday = existingRecords.some(
      r => r.studentId === student.id && r.date === today
    );
    return !hasRecordToday;
  });

  const filteredStudents = studentsWithoutRecord.filter(student =>
    student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.dni.includes(searchTerm)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      alert('Por favor selecciona un alumno');
      return;
    }
    onSubmit(selectedStudent, selectedStatus);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Registrar Asistencia Manual</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {studentsWithoutRecord.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-checkbox-circle-line text-3xl text-teal-600"></i>
              </div>
              <p className="text-gray-600 font-medium">Todos los alumnos ya fueron registrados hoy</p>
            </div>
          ) : (
            <>
              {/* Búsqueda de alumno */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Buscar Alumno
                </label>
                <div className="relative">
                  <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por nombre o DNI..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                  />
                </div>
              </div>

              {/* Lista de alumnos */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Seleccionar Alumno ({filteredStudents.length} disponibles)
                </label>
                <div className="border border-gray-300 rounded-lg max-h-60 overflow-y-auto">
                  {filteredStudents.length === 0 ? (
                    <div className="p-4 text-center text-gray-500 text-sm">
                      No se encontraron alumnos sin registro
                    </div>
                  ) : (
                    filteredStudents.map((student) => (
                      <label
                        key={student.id}
                        className={`flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer transition-colors border-b border-gray-100 last:border-b-0 ${
                          selectedStudent === student.id ? 'bg-teal-50' : ''
                        }`}
                      >
                        <input
                          type="radio"
                          name="student"
                          value={student.id}
                          checked={selectedStudent === student.id}
                          onChange={(e) => setSelectedStudent(e.target.value)}
                          className="w-4 h-4 text-teal-600 focus:ring-teal-500 cursor-pointer"
                        />
                        <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-teal-600 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {student.fullName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {student.fullName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {student.grade} - {student.section} • DNI: {student.dni}
                          </p>
                        </div>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {/* Selector de estado */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Estado de Asistencia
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

              {/* Botones de acción */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer font-medium whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={filteredStudents.length === 0}
                  className="flex-1 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors cursor-pointer font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Registrar
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}