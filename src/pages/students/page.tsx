import { useState } from 'react';
import * as XLSX from 'xlsx';
import MainLayout from '../../components/layout/MainLayout';
import StudentTable from './components/StudentTable';
import StudentFilters from './components/StudentFilters';
import AddStudentModal from './components/AddStudentModal';
import ImportStudentsModal from './components/ImportStudentsModal';
import { useStudentsStore } from '../../hooks/useStudentsStore';
import type { Student } from '../../types';

function exportToExcel(students: Student[]) {
  const data = students.map((s) => ({
    'Nombre Completo': s.fullName,
    'DNI': s.dni,
    'Nivel': s.level,
    'Grado': s.grade,
    'Sección': s.section,
    'Turno': s.shift,
    'Nombre Tutor': s.tutorName,
    'Telegram ID Tutor': s.tutorTelegram,
    'Estado': s.status,
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);

  // Ajustar ancho de columnas
  worksheet['!cols'] = [
    { wch: 30 },
    { wch: 12 },
    { wch: 12 },
    { wch: 8 },
    { wch: 10 },
    { wch: 12 },
    { wch: 25 },
    { wch: 18 },
    { wch: 10 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Alumnos');

  XLSX.writeFile(workbook, `alumnos_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export default function Students() {
  const { students, addStudent, updateStudent, deleteStudent } = useStudentsStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    level: '',
    grade: '',
    section: '',
    status: '',
  });

  const filteredStudents = students.filter((student) => {
    const matchSearch =
      student.fullName.toLowerCase().includes(filters.search.toLowerCase()) ||
      student.dni.includes(filters.search);
    const matchLevel = !filters.level || student.level === filters.level;
    const matchGrade = !filters.grade || student.grade === filters.grade;
    const matchSection = !filters.section || student.section === filters.section;
    const matchStatus = !filters.status || student.status === filters.status;
    return matchSearch && matchLevel && matchGrade && matchSection && matchStatus;
  });

  const handleSaveStudent = (student: Student) => {
    addStudent(student);
  };

  const handleExport = () => {
    exportToExcel(students);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  return (
    <MainLayout title="Gestión de Alumnos" subtitle="Administra la información de todos los estudiantes">
      <div className="space-y-4 md:space-y-6">
        {exportSuccess && (
          <div className="fixed top-6 right-6 z-50 bg-green-500 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-3">
            <i className="ri-checkbox-circle-fill text-xl"></i>
            <span className="text-sm font-semibold">Lista exportada correctamente en Excel</span>
          </div>
        )}

        {/* Botones de acción - Responsive */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2.5 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="ri-add-line text-lg"></i>
              <span className="text-sm font-medium">Agregar Alumno</span>
            </button>
            <button
              onClick={() => setShowImportModal(true)}
              className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <i className="ri-upload-2-line text-lg"></i>
              <span className="text-sm font-medium">Importar Excel</span>
            </button>
          </div>
          <button
            onClick={handleExport}
            className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <i className="ri-file-excel-2-line text-lg text-green-600"></i>
            <span className="text-sm font-medium">Exportar Excel</span>
          </button>
        </div>

        {/* Botón de filtros en móvil */}
        <div className="lg:hidden">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
          >
            <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <i className="ri-filter-3-line text-lg"></i>
              Filtros
            </span>
            <i className={`ri-arrow-${showFilters ? 'up' : 'down'}-s-line text-gray-400`}></i>
          </button>
        </div>

        {/* Filtros - Colapsables en móvil */}
        <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
          <StudentFilters filters={filters} setFilters={setFilters} />
        </div>

        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-4 md:p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base md:text-lg font-bold text-gray-900">Lista de Alumnos</h3>
                <p className="text-xs md:text-sm text-gray-500 mt-1">
                  {filteredStudents.length} estudiantes encontrados
                </p>
              </div>
            </div>
          </div>
          <StudentTable students={filteredStudents} onUpdate={updateStudent} onDelete={deleteStudent} />
        </div>
      </div>

      {showAddModal && (
        <AddStudentModal
          onClose={() => setShowAddModal(false)}
          onSave={handleSaveStudent}
        />
      )}

      {showImportModal && (
        <ImportStudentsModal
          onClose={() => setShowImportModal(false)}
          onImport={(newStudents) => {
            newStudents.forEach((s) => addStudent(s));
            setShowImportModal(false);
          }}
          existingStudents={students}
        />
      )}
    </MainLayout>
  );
}