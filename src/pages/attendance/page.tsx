import { useState, useCallback, useEffect, useRef } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import QRScanner from './components/QRScanner';
import ManualAttendanceModal from './components/ManualAttendanceModal';
import EditAttendanceModal from './components/EditAttendanceModal';
import ScanResultPanel from './components/ScanResultPanel';
import { useStudentsStore } from '../../hooks/useStudentsStore';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { useScheduleConfig } from '../../hooks/useScheduleConfig';
import { useWhatsAppTemplate } from '../../hooks/useWhatsAppTemplate';
import type { AttendanceRecord, Student } from '../../types/index';

const AUTO_TELEGRAM_FLAG_KEY = 'school_auto_telegram_sent';

function getAutoTelegramFlags(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(AUTO_TELEGRAM_FLAG_KEY) || '{}');
  } catch {
    return {};
  }
}

function setAutoTelegramFlag(key: string) {
  const flags = getAutoTelegramFlags();
  flags[key] = true;
  localStorage.setItem(AUTO_TELEGRAM_FLAG_KEY, JSON.stringify(flags));
}

function wasAutoTelegramSent(key: string): boolean {
  return getAutoTelegramFlags()[key] === true;
}

// Función para determinar el turno activo según la hora actual
export function getActiveShift(
  currentTime: string,
  config: {
    morning: { punctualityLimit: string; lateLimit: string; closeTime: string };
    afternoon: { punctualityLimit: string; lateLimit: string; closeTime: string };
  }
): 'Mañana' | 'Tarde' | null {
  const toMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const current = toMinutes(currentTime);

  // Turno Mañana: desde 60 min antes del límite de presente hasta la hora de falta
  const morningStart = toMinutes(config.morning.punctualityLimit) - 60;
  const morningClose = toMinutes(config.morning.closeTime);

  // Turno Tarde: desde 60 min antes del límite de presente hasta la hora de falta
  const afternoonStart = toMinutes(config.afternoon.punctualityLimit) - 60;
  const afternoonClose = toMinutes(config.afternoon.closeTime);

  if (current >= morningStart && current <= morningClose) return 'Mañana';
  if (current >= afternoonStart && current <= afternoonClose) return 'Tarde';
  return null;
}

export function calculateAttendanceStatus(
  currentTime: string,
  config: { punctualityLimit: string; lateLimit: string; closeTime: string }
): 'Presente' | 'Tardanza' | 'Falta' {
  const toMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const current = toMinutes(currentTime);
  const punctuality = toMinutes(config.punctualityLimit);
  const late = toMinutes(config.lateLimit);
  const close = toMinutes(config.closeTime);

  // Antes o en el límite de presente → Presente
  if (current <= punctuality) return 'Presente';
  // Entre límite presente y límite tardanza → Tardanza
  if (current <= late) return 'Tardanza';
  // Entre límite tardanza y hora de falta automática → Falta (llegó tarde pero aún puede registrar)
  if (current < close) return 'Falta';
  // Igual o después de la hora de falta automática → Falta (cierre)
  return 'Falta';
}

export function getCurrentDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function buildWhatsAppMessage(
  student: Student,
  status: string,
  date: string,
  time: string,
  template: string
): string {
  const [year, month, day] = date.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  const dateFormatted = dateObj.toLocaleDateString('es-PE', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  return template
    .replace('[Nombre del Alumno]', student.fullName)
    .replace('[Grado y Sección]', `${student.grade}° ${student.section}`)
    .replace('[Fecha]', dateFormatted)
    .replace('[Hora]', time)
    .replace('[Estado]', status);
}

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

async function sendTelegramMessage(
  chatId: string,
  message: string,
  studentName: string,
  attendanceStatus: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/send-telegram`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chatId,
        message,
        studentName,
        attendanceStatus,
      }),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error al enviar mensaje de Telegram:', error);
    return { success: false, error: 'Error de conexión' };
  }
}

export default function Attendance() {
  const { students } = useStudentsStore();
  const {
    records: attendanceRecords,
    addRecord,
    addMultipleRecords,
    updateRecord,
    hasAttendanceToday,
    getTodayRecords,
    isAutoCloseExecutedToday,
    markAutoCloseExecuted,
  } = useAttendanceStore();
  const { config: scheduleConfig } = useScheduleConfig();
  const { template: whatsappTemplate } = useWhatsAppTemplate();

  // Ref para evitar envíos duplicados de Telegram
  const sendingTelegramRef = useRef<Set<string>>(new Set());
  
  // Refs para controlar cierre automático por turno
  const autoCloseMorningExecutedRef = useRef(false);
  const autoCloseAfternoonExecutedRef = useRef(false);

  const [scanResult, setScanResult] = useState<{
    student: Student;
    status: 'Presente' | 'Tardanza' | 'Falta';
    time: string;
    date: string;
    whatsappMessage: string;
    alreadyRegistered?: boolean;
    notFound?: boolean;
    telegramSent?: boolean;
    telegramError?: string;
    noTelegram?: boolean;
    wrongShift?: 'Mañana' | 'Tarde';
  } | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [filters, setFilters] = useState({ grade: '', section: '', status: '' });
  const [activeTab, setActiveTab] = useState<'scanner' | 'records'>('scanner');
  const [autoCloseNotification, setAutoCloseNotification] = useState<{
    show: boolean;
    shift: 'Mañana' | 'Tarde';
    closeTime: string;
  } | null>(null);

  // Cierre automático por turno
  useEffect(() => {
    const checkAutoClose = () => {
      const currentTime = getCurrentTime();
      const currentDate = getCurrentDate();
      const toMinutes = (t: string) => {
        const [h, m] = t.split(':').map(Number);
        return h * 60 + m;
      };
      const current = toMinutes(currentTime);

      // Verificar cierre turno Mañana
      const morningClose = toMinutes(scheduleConfig.morning.closeTime);
      if (current > morningClose && !autoCloseMorningExecutedRef.current) {
        autoCloseMorningExecutedRef.current = true;

        const morningStudents = students.filter(
          (s) => s.status === 'Activo' && s.shift === 'Mañana'
        );
        const unregisteredMorning = morningStudents.filter((s) => !hasAttendanceToday(s.id));
        
        if (unregisteredMorning.length > 0) {
          const autoRecords: AttendanceRecord[] = unregisteredMorning.map((student) => ({
            id: `auto-morning-${Date.now()}-${student.id}`,
            studentId: student.id,
            studentName: student.fullName,
            date: currentDate,
            time: scheduleConfig.morning.closeTime,
            status: 'Falta',
            method: 'Auto',
            registeredBy: 'Sistema',
          }));
          addMultipleRecords(autoRecords);
          setAutoCloseNotification({
            show: true,
            shift: 'Mañana',
            closeTime: scheduleConfig.morning.closeTime,
          });
          setTimeout(() => setAutoCloseNotification(null), 10000);
        }

        // Enviar Telegram a todos los del turno Mañana sin importar si ya tenían registro
        // (solo si no se envió antes hoy)
        const telegramFlagKey = `morning-telegram-${currentDate}`;
        if (!wasAutoTelegramSent(telegramFlagKey)) {
          setAutoTelegramFlag(telegramFlagKey);
          const studentsToNotify = unregisteredMorning.length > 0
            ? unregisteredMorning
            : morningStudents.filter((s) => {
                // Si ya tenían falta registrada hoy pero no se envió Telegram
                const todayRec = attendanceRecords.find(
                  (r) => r.studentId === s.id && r.date === currentDate && r.status === 'Falta'
                );
                return !!todayRec;
              });

          studentsToNotify.forEach((student) => {
            if (!student.tutorTelegram) return;
            const lockKey = `${student.id}-${currentDate}-auto`;
            if (sendingTelegramRef.current.has(lockKey)) return;
            sendingTelegramRef.current.add(lockKey);
            const message = buildWhatsAppMessage(
              student,
              'Falta',
              currentDate,
              scheduleConfig.morning.closeTime,
              whatsappTemplate
            );
            sendTelegramMessage(
              student.tutorTelegram,
              message,
              student.fullName,
              'Falta'
            ).finally(() => {
              setTimeout(() => {
                sendingTelegramRef.current.delete(lockKey);
              }, 10000);
            });
          });
        }
      }

      // Verificar cierre turno Tarde
      const afternoonClose = toMinutes(scheduleConfig.afternoon.closeTime);
      if (current > afternoonClose && !autoCloseAfternoonExecutedRef.current) {
        autoCloseAfternoonExecutedRef.current = true;

        const afternoonStudents = students.filter(
          (s) => s.status === 'Activo' && s.shift === 'Tarde'
        );
        const unregisteredAfternoon = afternoonStudents.filter((s) => !hasAttendanceToday(s.id));
        
        if (unregisteredAfternoon.length > 0) {
          const autoRecords: AttendanceRecord[] = unregisteredAfternoon.map((student) => ({
            id: `auto-afternoon-${Date.now()}-${student.id}`,
            studentId: student.id,
            studentName: student.fullName,
            date: currentDate,
            time: scheduleConfig.afternoon.closeTime,
            status: 'Falta',
            method: 'Auto',
            registeredBy: 'Sistema',
          }));
          addMultipleRecords(autoRecords);
          setAutoCloseNotification({
            show: true,
            shift: 'Tarde',
            closeTime: scheduleConfig.afternoon.closeTime,
          });
          setTimeout(() => setAutoCloseNotification(null), 10000);
        }

        // Enviar Telegram a todos del turno Tarde sin importar si ya tenían registro
        const telegramFlagKey = `afternoon-telegram-${currentDate}`;
        if (!wasAutoTelegramSent(telegramFlagKey)) {
          setAutoTelegramFlag(telegramFlagKey);
          const studentsToNotify = unregisteredAfternoon.length > 0
            ? unregisteredAfternoon
            : afternoonStudents.filter((s) => {
                const todayRec = attendanceRecords.find(
                  (r) => r.studentId === s.id && r.date === currentDate && r.status === 'Falta'
                );
                return !!todayRec;
              });

          studentsToNotify.forEach((student) => {
            if (!student.tutorTelegram) return;
            const lockKey = `${student.id}-${currentDate}-auto`;
            if (sendingTelegramRef.current.has(lockKey)) return;
            sendingTelegramRef.current.add(lockKey);
            const message = buildWhatsAppMessage(
              student,
              'Falta',
              currentDate,
              scheduleConfig.afternoon.closeTime,
              whatsappTemplate
            );
            sendTelegramMessage(
              student.tutorTelegram,
              message,
              student.fullName,
              'Falta'
            ).finally(() => {
              setTimeout(() => {
                sendingTelegramRef.current.delete(lockKey);
              }, 10000);
            });
          });
        }
      }
    };
    
    checkAutoClose();
    const interval = setInterval(checkAutoClose, 60000);
    return () => clearInterval(interval);
  }, [students, hasAttendanceToday, addMultipleRecords, scheduleConfig, whatsappTemplate, attendanceRecords]);

  const handleQRScanned = useCallback(
    async (qrCode: string) => {
      let studentId: string | null = null;
      try {
        const parsed = JSON.parse(qrCode);
        studentId = parsed.id ?? null;
      } catch {
        studentId = null;
      }

      const student =
        students.find((s) => s.id === studentId) ||
        students.find((s) => s.qrCode === qrCode);

      if (!student) {
        setScanResult({
          student: {} as Student,
          status: 'Falta',
          time: getCurrentTime(),
          date: getCurrentDate(),
          whatsappMessage: '',
          notFound: true,
        });
        return;
      }

      const currentTime = getCurrentTime();
      const currentDate = getCurrentDate();

      // Configuración del turno propio del alumno
      const shiftConfig = student.shift === 'Mañana'
        ? scheduleConfig.morning
        : scheduleConfig.afternoon;

      const toMinutes = (t: string) => {
        const [h, m] = t.split(':').map(Number);
        return h * 60 + m;
      };

      const current = toMinutes(currentTime);
      const closeTime = toMinutes(shiftConfig.closeTime);

      // Si ya pasó la hora de falta automática del turno del alumno → bloquear
      if (current >= closeTime) {
        setScanResult({
          student,
          status: 'Falta',
          time: currentTime,
          date: currentDate,
          whatsappMessage: '',
          wrongShift: student.shift,
        });
        return;
      }

      // Verificar turno activo para bloquear si hay otro turno activo y el alumno es de otro turno
      const activeShift = getActiveShift(currentTime, scheduleConfig);
      if (activeShift !== null && student.shift !== activeShift) {
        setScanResult({
          student,
          status: 'Falta',
          time: currentTime,
          date: currentDate,
          whatsappMessage: '',
          wrongShift: student.shift,
        });
        return;
      }

      // Calcular estado según el horario del turno propio del alumno
      const status = calculateAttendanceStatus(currentTime, shiftConfig);
      const whatsappMessage = buildWhatsAppMessage(student, status, currentDate, currentTime, whatsappTemplate);

      if (hasAttendanceToday(student.id)) {
        setScanResult({ student, status, time: currentTime, date: currentDate, whatsappMessage, alreadyRegistered: true });
        return;
      }

      const newRecord: AttendanceRecord = {
        id: String(Date.now()),
        studentId: student.id,
        studentName: student.fullName,
        date: currentDate,
        time: currentTime,
        status,
        method: 'QR',
        registeredBy: 'Admin',
      };

      addRecord(newRecord);
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);

      const lockKey = `${student.id}-${currentDate}`;

      if (student.tutorTelegram) {
        // Si ya se está enviando para este alumno hoy, no enviar de nuevo
        if (sendingTelegramRef.current.has(lockKey)) {
          setScanResult({
            student,
            status,
            time: currentTime,
            date: currentDate,
            whatsappMessage,
            telegramSent: true,
          });
          return;
        }

        sendingTelegramRef.current.add(lockKey);

        const telegramResult = await sendTelegramMessage(
          student.tutorTelegram,
          whatsappMessage,
          student.fullName,
          status
        );

        // Liberar el lock después de 10 segundos
        setTimeout(() => {
          sendingTelegramRef.current.delete(lockKey);
        }, 10000);

        setScanResult({
          student,
          status,
          time: currentTime,
          date: currentDate,
          whatsappMessage,
          telegramSent: telegramResult.success,
          telegramError: telegramResult.error,
        });
      } else {
        setScanResult({
          student,
          status,
          time: currentTime,
          date: currentDate,
          whatsappMessage,
          noTelegram: true,
        });
      }
    },
    [students, hasAttendanceToday, addRecord, scheduleConfig, whatsappTemplate]
  );

  const handleManualAttendance = async (studentId: string, status: 'Presente' | 'Tardanza' | 'Falta') => {
    const student = students.find((s) => s.id === studentId);
    if (!student || hasAttendanceToday(studentId)) return;
    
    const currentTime = getCurrentTime();
    const currentDate = getCurrentDate();
    
    const newRecord: AttendanceRecord = {
      id: String(Date.now()),
      studentId: student.id,
      studentName: student.fullName,
      date: currentDate,
      time: currentTime,
      status,
      method: 'Manual',
      registeredBy: 'Admin',
    };
    
    addRecord(newRecord);
    setShowManualModal(false);

    // Enviar mensaje de Telegram automáticamente
    if (student.tutorTelegram) {
      const message = buildWhatsAppMessage(student, status, currentDate, currentTime, whatsappTemplate);
      await sendTelegramMessage(
        student.tutorTelegram,
        message,
        student.fullName,
        status
      );
    }
  };

  const handleEditAttendance = (recordId: string, newStatus: 'Presente' | 'Tardanza' | 'Falta') => {
    updateRecord(recordId, { status: newStatus });
    setShowEditModal(false);
    setEditingRecord(null);
  };

  const todayRecords = getTodayRecords();
  const presentCount = todayRecords.filter((r) => r.status === 'Presente').length;
  const lateCount = todayRecords.filter((r) => r.status === 'Tardanza').length;
  const activeStudents = students.filter((s) => s.status === 'Activo');
  const absentCount = Math.max(0, activeStudents.length - todayRecords.length);
  const unregisteredStudents = activeStudents.filter((s) => !hasAttendanceToday(s.id));

  // Alumnos con Tardanza o Falta para notificar
  const lateStudentsToday = todayRecords
    .filter((r) => r.status === 'Tardanza')
    .map((r) => students.find((s) => s.id === r.studentId))
    .filter((s): s is Student => s !== undefined);

  const absentStudentsToday = todayRecords
    .filter((r) => r.status === 'Falta')
    .map((r) => students.find((s) => s.id === r.studentId))
    .filter((s): s is Student => s !== undefined);

  const studentsToNotify = [...lateStudentsToday, ...absentStudentsToday];

  const filteredRecords = todayRecords.filter((record) => {
    const student = students.find((s) => s.id === record.studentId);
    if (!student) return false;
    if (filters.grade && student.grade !== filters.grade) return false;
    if (filters.section && student.section !== filters.section) return false;
    if (filters.status && record.status !== filters.status) return false;
    return true;
  });

  const uniqueGrades = Array.from(new Set(students.map((s) => s.grade))).sort();
  const uniqueSections = Array.from(new Set(students.map((s) => s.section))).sort();

  const getStatusColor = (status: string) => {
    if (status === 'Presente') return 'bg-green-100 text-green-700';
    if (status === 'Tardanza') return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  return (
    <MainLayout title="Control de Asistencia" subtitle="Escanea el QR del alumno para registrar asistencia automáticamente">
      <div className="space-y-4 md:space-y-6">

        {autoCloseNotification?.show && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 md:px-5 py-3 md:py-4 flex items-start gap-3 animate-pulse">
            <div className="w-8 md:w-10 h-8 md:h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
              <i className="ri-alarm-warning-line text-red-600 text-lg md:text-xl"></i>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs md:text-sm font-bold text-red-900 mb-1">
                Cierre automático ejecutado - Turno {autoCloseNotification.shift}
              </h4>
              <p className="text-xs md:text-sm text-red-700">
                Se ha pasado la hora límite de registro del turno {autoCloseNotification.shift} ({autoCloseNotification.closeTime}).
                Los alumnos sin registro han sido marcados automáticamente como "Falta".
              </p>
            </div>
            <button
              onClick={() => setAutoCloseNotification(null)}
              className="w-7 h-7 md:w-8 md:h-8 flex items-center justify-center text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer flex-shrink-0"
            >
              <i className="ri-close-line text-base md:text-lg"></i>
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-4 flex items-center gap-3">
            <div className="w-9 h-9 md:w-11 md:h-11 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <i className="ri-group-line text-teal-600 text-lg md:text-xl"></i>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500 truncate">Registrados</p>
              <p className="text-xl md:text-2xl font-bold text-gray-900">{todayRecords.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-4 flex items-center gap-3">
            <div className="w-9 h-9 md:w-11 md:h-11 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <i className="ri-checkbox-circle-line text-green-600 text-lg md:text-xl"></i>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500 truncate">Presentes</p>
              <p className="text-xl md:text-2xl font-bold text-green-600">{presentCount}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-4 flex items-center gap-3">
            <div className="w-9 h-9 md:w-11 md:h-11 bg-yellow-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <i className="ri-time-line text-yellow-600 text-lg md:text-xl"></i>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500 truncate">Tardanzas</p>
              <p className="text-xl md:text-2xl font-bold text-yellow-600">{lateCount}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-4 flex items-center gap-3">
            <div className="w-9 h-9 md:w-11 md:h-11 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <i className="ri-close-circle-line text-red-600 text-lg md:text-xl"></i>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500 truncate">Sin registrar</p>
              <p className="text-xl md:text-2xl font-bold text-red-600">{absentCount}</p>
            </div>
          </div>
        </div>

        {/* Horario por turno */}
        <div className="bg-teal-50 border border-teal-200 rounded-xl px-4 md:px-5 py-3 space-y-2">
          <div className="flex items-center gap-2 text-teal-700 font-medium text-xs md:text-sm">
            <i className="ri-time-line"></i>
            Horarios activos:
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-white rounded-lg p-3 border border-amber-200">
              <div className="flex items-center gap-2 mb-2">
                <i className="ri-sun-line text-amber-600"></i>
                <span className="font-bold text-amber-700 text-sm">Turno Mañana</span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1 text-green-700">
                  <i className="ri-checkbox-circle-fill text-green-500"></i>
                  <strong>Presente:</strong>&nbsp;hasta las {scheduleConfig.morning.punctualityLimit}
                </div>
                <div className="flex items-center gap-1 text-yellow-700">
                  <i className="ri-time-fill text-yellow-500"></i>
                  <strong>Tardanza:</strong>&nbsp;{scheduleConfig.morning.punctualityLimit} – {scheduleConfig.morning.lateLimit}
                </div>
                <div className="flex items-center gap-1 text-red-700">
                  <i className="ri-close-circle-fill text-red-500"></i>
                  <strong>Falta automática:</strong>&nbsp;desde las {scheduleConfig.morning.closeTime}
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg p-3 border border-indigo-200">
              <div className="flex items-center gap-2 mb-2">
                <i className="ri-moon-line text-indigo-600"></i>
                <span className="font-bold text-indigo-700 text-sm">Turno Tarde</span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1 text-green-700">
                  <i className="ri-checkbox-circle-fill text-green-500"></i>
                  <strong>Presente:</strong>&nbsp;hasta las {scheduleConfig.afternoon.punctualityLimit}
                </div>
                <div className="flex items-center gap-1 text-yellow-700">
                  <i className="ri-time-fill text-yellow-500"></i>
                  <strong>Tardanza:</strong>&nbsp;{scheduleConfig.afternoon.punctualityLimit} – {scheduleConfig.afternoon.lateLimit}
                </div>
                <div className="flex items-center gap-1 text-red-700">
                  <i className="ri-close-circle-fill text-red-500"></i>
                  <strong>Falta automática:</strong>&nbsp;desde las {scheduleConfig.afternoon.closeTime}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-full overflow-x-auto">
          <button
            onClick={() => setActiveTab('scanner')}
            className={`flex-1 min-w-fit px-4 md:px-5 py-2 rounded-lg text-xs md:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'scanner' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <i className="ri-qr-scan-2-line mr-2"></i>
            Escanear QR
          </button>
          <button
            onClick={() => setActiveTab('records')}
            className={`flex-1 min-w-fit px-4 md:px-5 py-2 rounded-lg text-xs md:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'records' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <i className="ri-list-check-2 mr-2"></i>
            Registros del día
            {todayRecords.length > 0 && (
              <span className="ml-2 bg-teal-500 text-white text-xs px-2 py-0.5 rounded-full">
                {todayRecords.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'scanner' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            <QRScanner onScanSuccess={handleQRScanned} />
            <ScanResultPanel
              result={scanResult}
              onDismiss={() => setScanResult(null)}
            />
          </div>
        )}

        {activeTab === 'records' && (
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="p-4 md:p-5 border-b border-gray-200">
              <div className="flex flex-col gap-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-gray-900">Registros de Hoy</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {new Date().toLocaleDateString('es-PE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    {' · '}{filteredRecords.length} registros
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
                  <select
                    value={filters.grade}
                    onChange={(e) => setFilters((p) => ({ ...p, grade: e.target.value }))}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-xs md:text-sm focus:ring-2 focus:ring-teal-500 cursor-pointer"
                  >
                    <option value="">Todos los grados</option>
                    {uniqueGrades.map((g) => <option key={g} value={g}>{g}°</option>)}
                  </select>
                  <select
                    value={filters.section}
                    onChange={(e) => setFilters((p) => ({ ...p, section: e.target.value }))}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-xs md:text-sm focus:ring-2 focus:ring-teal-500 cursor-pointer"
                  >
                    <option value="">Todas las secciones</option>
                    {uniqueSections.map((s) => <option key={s} value={s}>Sección {s}</option>)}
                  </select>
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-xs md:text-sm focus:ring-2 focus:ring-teal-500 cursor-pointer"
                  >
                    <option value="">Todos los estados</option>
                    <option value="Presente">Presente</option>
                    <option value="Tardanza">Tardanza</option>
                    <option value="Falta">Falta</option>
                  </select>
                  <button
                    onClick={() => setShowManualModal(true)}
                    className="px-3 md:px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors whitespace-nowrap cursor-pointer text-xs md:text-sm font-medium flex items-center justify-center gap-1"
                  >
                    <i className="ri-add-line"></i>
                    Registrar Manual
                  </button>
                </div>
                {unregisteredStudents.length > 0 && (
                  <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-3">
                    <i className="ri-alert-line text-orange-500 text-base md:text-lg flex-shrink-0 mt-0.5"></i>
                    <p className="text-xs md:text-sm text-orange-800">
                      <strong>{unregisteredStudents.length} alumno{unregisteredStudents.length !== 1 ? 's' : ''} sin registrar:</strong>{' '}
                      {unregisteredStudents.slice(0, 3).map((s) => s.fullName).join(', ')}
                      {unregisteredStudents.length > 3 && ` y ${unregisteredStudents.length - 3} más`}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Tabla desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Alumno</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Grado</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Turno</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Hora</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Método</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center">
                        <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <i className="ri-inbox-line text-gray-400 text-2xl"></i>
                        </div>
                        <p className="text-sm text-gray-500">No hay registros hoy</p>
                        <p className="text-xs text-gray-400 mt-1">Escanea códigos QR para comenzar</p>
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((record) => {
                      const student = students.find((s) => s.id === record.studentId);
                      return (
                        <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 text-sm font-bold flex-shrink-0">
                                {record.studentName.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{record.studentName}</p>
                                <p className="text-xs text-gray-400">{student?.dni}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-700">{student?.grade}° {student?.section}</td>
                          <td className="px-5 py-3">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                              student?.shift === 'Mañana' 
                                ? 'bg-amber-100 text-amber-700' 
                                : 'bg-indigo-100 text-indigo-700'
                            }`}>
                              <i className={`${student?.shift === 'Mañana' ? 'ri-sun-line' : 'ri-moon-line'} text-xs`}></i>
                              {student?.shift}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-700">
                            <i className="ri-time-line text-gray-400 mr-1"></i>{record.time}
                          </td>
                          <td className="px-5 py-3">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap flex-shrink-0 ${getStatusColor(record.status)}`}>
                              {record.status === 'Presente' && '✓ '}
                              {record.status === 'Tardanza' && '⚠ '}
                              {record.status === 'Falta' && '✗ '}
                              {record.status}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <i className={record.method === 'QR' ? 'ri-qr-code-line' : 'ri-edit-line'}></i>
                              {record.method}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <button
                              onClick={() => { setEditingRecord(record); setShowEditModal(true); }}
                              className="w-8 h-8 flex items-center justify-center text-teal-600 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <i className="ri-edit-line text-base"></i>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Lista móvil */}
            <div className="md:hidden divide-y divide-gray-200">
              {filteredRecords.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <i className="ri-inbox-line text-gray-400 text-2xl"></i>
                  </div>
                  <p className="text-sm text-gray-500">No hay registros hoy</p>
                  <p className="text-xs text-gray-400 mt-1">Escanea códigos QR para comenzar</p>
                </div>
              ) : (
                filteredRecords.map((record) => {
                  const student = students.find((s) => s.id === record.studentId);
                  return (
                    <div key={record.id} className="p-4">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 text-sm font-bold flex-shrink-0">
                          {record.studentName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-gray-900 mb-1">{record.studentName}</h4>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                            <span>{student?.dni}</span>
                            <span>•</span>
                            <span>{student?.grade}° {student?.section}</span>
                            <span>•</span>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                              student?.shift === 'Mañana' 
                                ? 'bg-amber-100 text-amber-700' 
                                : 'bg-indigo-100 text-indigo-700'
                            }`}>
                              <i className={`${student?.shift === 'Mañana' ? 'ri-sun-line' : 'ri-moon-line'} text-xs`}></i>
                              {student?.shift}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <i className="ri-time-line"></i>
                              {record.time}
                            </span>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap flex-shrink-0 ${getStatusColor(record.status)}`}>
                          {record.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <i className={record.method === 'QR' ? 'ri-qr-code-line' : 'ri-edit-line'}></i>
                          Método: {record.method}
                        </span>
                        <button
                          onClick={() => { setEditingRecord(record); setShowEditModal(true); }}
                          className="px-3 py-1.5 bg-teal-50 text-teal-700 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer text-xs font-medium flex items-center gap-1"
                        >
                          <i className="ri-edit-line"></i>
                          Editar
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </div>

      {showManualModal && (
        <ManualAttendanceModal
          students={unregisteredStudents}
          existingRecords={attendanceRecords}
          onClose={() => setShowManualModal(false)}
          onSubmit={handleManualAttendance}
        />
      )}

      {showEditModal && editingRecord && (
        <EditAttendanceModal
          record={editingRecord}
          onClose={() => { setShowEditModal(false); setEditingRecord(null); }}
          onSubmit={handleEditAttendance}
        />
      )}
    </MainLayout>
  );
}