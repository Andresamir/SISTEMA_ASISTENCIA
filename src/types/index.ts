export interface Student {
  id: string;
  fullName: string;
  dni: string;
  level: 'Primaria' | 'Secundaria';
  grade: string;
  section: string;
  shift: 'Mañana' | 'Tarde';
  tutorName: string;
  tutorTelegram: string;
  qrCode: string;
  status: 'Activo' | 'Inactivo';
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  time: string;
  status: 'Presente' | 'Tardanza' | 'Falta';
  method: 'QR' | 'Manual';
  registeredBy: string;
}

export interface ShiftSchedule {
  punctualityLimit: string;
  lateLimit: string;
  closeTime: string;
}

export interface ScheduleConfig {
  morning: ShiftSchedule;
  afternoon: ShiftSchedule;
}

export interface DashboardStats {
  totalStudents: number;
  presentToday: number;
  lateToday: number;
  absentToday: number;
  attendancePercentage: number;
}