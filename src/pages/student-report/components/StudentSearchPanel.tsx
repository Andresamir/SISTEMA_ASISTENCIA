
import { useState } from 'react';
import type { Student } from '../../../types';

interface Props {
  students: Student[];
  selectedStudent: Student | null;
  onSelect: (student: Student) => void;
}

export default function StudentSearchPanel({ students, selectedStudent, onSelect }: Props) {
  const [search, setSearch] = useState('');
  const [showList, setShowList] = useState(false);

  const filtered = students.filter(
    (s) =>
      s.status === 'Activo' &&
      (s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.dni.includes(search) ||
        s.grade.toLowerCase().includes(search.toLowerCase()))
  );

  const handleSelect = (student: Student) => {
    onSelect(student);
    setSearch(student.fullName);
    setShowList(false);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #071544, #1A3580)' }}>
          <i className="ri-search-line text-white text-lg"></i>
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900">Buscar Alumno</h3>
          <p className="text-xs text-gray-500">Ingresa el nombre o DNI del estudiante</p>
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <i className="ri-user-search-line text-gray-400 text-base"></i>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShowList(true);
          }}
          onFocus={() => setShowList(true)}
          placeholder="Nombre del alumno o DNI..."
          className="w-full pl-10 pr-4 py-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:outline-none"
          style={{ '--tw-ring-color': '#071544' } as React.CSSProperties}
        />
        {search && (
          <button
            onClick={() => { setSearch(''); setShowList(false); }}
            className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
          >
            <i className="ri-close-line text-gray-400 text-base"></i>
          </button>
        )}
      </div>

      {showList && search.length > 0 && (
        <div className="mt-2 border border-gray-200 rounded-lg overflow-hidden shadow-lg max-h-64 overflow-y-auto z-10 relative bg-white">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <i className="ri-user-unfollow-line text-gray-300 text-3xl mb-2 block"></i>
              <p className="text-sm text-gray-500">No se encontraron alumnos</p>
            </div>
          ) : (
            filtered.map((student) => (
              <button
                key={student.id}
                onClick={() => handleSelect(student)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-100 last:border-0 text-left"
              >
                <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
                  style={{ background: 'linear-gradient(135deg, #071544, #1A3580)' }}>
                  {student.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{student.fullName}</p>
                  <p className="text-xs text-gray-500">
                    {student.grade} &quot;{student.section}&quot; · DNI: {student.dni}
                  </p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                  student.level === 'Primaria' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {student.level}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {selectedStudent && (
        <div className="mt-4 p-4 rounded-xl border-2 flex items-center gap-4"
          style={{ borderColor: '#D4A017', background: 'linear-gradient(135deg, #071544 0%, #0A1F5C 100%)' }}>
          <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 text-white text-lg font-bold border-2"
            style={{ borderColor: '#D4A017', background: 'rgba(212,160,23,0.2)' }}>
            {selectedStudent.fullName.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-white truncate">{selectedStudent.fullName}</p>
            <p className="text-xs mt-0.5" style={{ color: '#F0C040' }}>
              {selectedStudent.grade} &quot;{selectedStudent.section}&quot; · {selectedStudent.level}
            </p>
            <p className="text-xs text-white/60 mt-0.5">DNI: {selectedStudent.dni} · Tutor: {selectedStudent.tutorName}</p>
          </div>
          <i className="ri-checkbox-circle-fill text-2xl flex-shrink-0" style={{ color: '#D4A017' }}></i>
        </div>
      )}
    </div>
  );
}
