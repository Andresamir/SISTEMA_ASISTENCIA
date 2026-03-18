
export const mockAttendance: {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  time: string;
  status: 'Presente' | 'Tardanza' | 'Falta';
  method: 'QR' | 'Manual';
  registeredBy: string;
}[] = [];
