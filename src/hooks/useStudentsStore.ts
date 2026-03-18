import { useLocalStorage } from './useLocalStorage';
import type { Student } from '../types';

const STORAGE_KEY = 'school_students';
const ATTENDANCE_KEY = 'school_attendance';
const AUTO_ABSENT_FLAG_KEY = 'school_auto_absent_executed';

export function useStudentsStore() {
  const [students, setStudents] = useLocalStorage<Student[]>(STORAGE_KEY, []);
  const [, setAttendanceRecords] = useLocalStorage<unknown[]>(ATTENDANCE_KEY, []);

  const addStudent = (student: Student) => {
    setStudents((prev) => [student, ...prev]);
  };

  const updateStudent = (id: string, updates: Partial<Student>) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  };

  const deleteStudent = (id: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
    // También eliminar todos los registros de asistencia de ese alumno
    setAttendanceRecords((prev) =>
      (prev as Array<{ studentId: string }>).filter((r) => r.studentId !== id)
    );
  };

  const clearAllStudents = () => {
    setStudents([]);
    setAttendanceRecords([]);
    localStorage.removeItem(AUTO_ABSENT_FLAG_KEY);
  };

  return { students, setStudents, addStudent, updateStudent, deleteStudent, clearAllStudents };
}
