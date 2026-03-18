import { useEffect, useRef } from 'react';
import { useScheduleConfig } from './useScheduleConfig';
import { useWhatsAppTemplate } from './useWhatsAppTemplate';
import type { AttendanceRecord, Student } from '../types';

const STORAGE_KEY_STUDENTS = 'school_students';
const STORAGE_KEY_ATTENDANCE = 'school_attendance';
const AUTO_TELEGRAM_FLAG_KEY = 'school_auto_telegram_sent';
const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

function getLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Lee estudiantes directamente desde localStorage (siempre fresco)
function readStudentsFromStorage(): Student[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STUDENTS);
    return raw ? (JSON.parse(raw) as Student[]) : [];
  } catch {
    return [];
  }
}

// Lee registros de asistencia directamente desde localStorage (siempre fresco)
function readAttendanceFromStorage(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ATTENDANCE);
    return raw ? (JSON.parse(raw) as AttendanceRecord[]) : [];
  } catch {
    return [];
  }
}

// Guarda registros de asistencia directamente en localStorage
function saveAttendanceToStorage(records: AttendanceRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ATTENDANCE, JSON.stringify(records));
    // Notificar a los hooks de React para que se actualicen
    window.dispatchEvent(new CustomEvent('local-storage-sync', { detail: { key: STORAGE_KEY_ATTENDANCE } }));
  } catch {
    // ignorar
  }
}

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

function buildMessage(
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

async function sendTelegram(
  chatId: string,
  message: string,
  studentName: string,
  status: string
): Promise<void> {
  try {
    await fetch(`${SUPABASE_URL}/functions/v1/send-telegram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, message, studentName, attendanceStatus: status }),
    });
  } catch (err) {
    console.error('Error enviando Telegram automático:', err);
  }
}

export function useAutoClose() {
  const { config: scheduleConfig } = useScheduleConfig();
  const { template: whatsappTemplate } = useWhatsAppTemplate();

  const sendingRef = useRef<Set<string>>(new Set());
  // Guardamos referencias actualizadas para usarlas dentro del intervalo
  const scheduleRef = useRef(scheduleConfig);
  const templateRef = useRef(whatsappTemplate);

  useEffect(() => { scheduleRef.current = scheduleConfig; }, [scheduleConfig]);
  useEffect(() => { templateRef.current = whatsappTemplate; }, [whatsappTemplate]);

  useEffect(() => {
    const runAutoClose = () => {
      const currentTime = getCurrentTime();
      const currentDate = getLocalDateString();
      const current = toMinutes(currentTime);

      // Leer SIEMPRE desde localStorage para tener datos frescos
      const students = readStudentsFromStorage();
      const existingRecords = readAttendanceFromStorage();

      const hasAttendanceToday = (studentId: string): boolean =>
        existingRecords.some((r) => r.studentId === studentId && r.date === currentDate);

      const schedule = scheduleRef.current;
      const template = templateRef.current;

      // ── TURNO MAÑANA ──────────────────────────────────────────────
      const morningClose = toMinutes(schedule.morning.closeTime);
      if (current > morningClose) {
        const morningStudents = students.filter(
          (s) => s.status === 'Activo' && s.shift === 'Mañana'
        );
        const unregisteredMorning = morningStudents.filter(
          (s) => !hasAttendanceToday(s.id)
        );

        if (unregisteredMorning.length > 0) {
          const autoRecords: AttendanceRecord[] = unregisteredMorning.map((student) => ({
            id: `auto-morning-${currentDate}-${student.id}`,
            studentId: student.id,
            studentName: student.fullName,
            date: currentDate,
            time: schedule.morning.closeTime,
            status: 'Falta',
            method: 'Auto',
            registeredBy: 'Sistema',
          }));
          // Guardar directamente en localStorage (evita duplicados con ID fijo)
          const updatedRecords = [...autoRecords, ...existingRecords.filter(
            (r) => !autoRecords.some((ar) => ar.id === r.id)
          )];
          saveAttendanceToStorage(updatedRecords);
        }

        // Enviar Telegram (solo una vez por día)
        const telegramKey = `morning-telegram-${currentDate}`;
        if (!wasAutoTelegramSent(telegramKey)) {
          setAutoTelegramFlag(telegramKey);

          const alreadyAbsent = morningStudents.filter((s) => {
            if (unregisteredMorning.find((u) => u.id === s.id)) return false;
            return existingRecords.some(
              (r) => r.studentId === s.id && r.date === currentDate && r.status === 'Falta'
            );
          });

          const toNotify = [...unregisteredMorning, ...alreadyAbsent];

          toNotify.forEach((student) => {
            if (!student.tutorTelegram) return;
            const lockKey = `${student.id}-${currentDate}-auto-morning`;
            if (sendingRef.current.has(lockKey)) return;
            sendingRef.current.add(lockKey);

            const message = buildMessage(
              student, 'Falta', currentDate, schedule.morning.closeTime, template
            );
            sendTelegram(student.tutorTelegram, message, student.fullName, 'Falta')
              .finally(() => {
                setTimeout(() => sendingRef.current.delete(lockKey), 15000);
              });
          });
        }
      }

      // ── TURNO TARDE ───────────────────────────────────────────────
      const afternoonClose = toMinutes(schedule.afternoon.closeTime);
      if (current > afternoonClose) {
        // Releer registros frescos (pueden haber cambiado por el bloque de mañana)
        const freshRecords = readAttendanceFromStorage();
        const hasAttendanceTodayFresh = (studentId: string): boolean =>
          freshRecords.some((r) => r.studentId === studentId && r.date === currentDate);

        const afternoonStudents = students.filter(
          (s) => s.status === 'Activo' && s.shift === 'Tarde'
        );
        const unregisteredAfternoon = afternoonStudents.filter(
          (s) => !hasAttendanceTodayFresh(s.id)
        );

        if (unregisteredAfternoon.length > 0) {
          const autoRecords: AttendanceRecord[] = unregisteredAfternoon.map((student) => ({
            id: `auto-afternoon-${currentDate}-${student.id}`,
            studentId: student.id,
            studentName: student.fullName,
            date: currentDate,
            time: schedule.afternoon.closeTime,
            status: 'Falta',
            method: 'Auto',
            registeredBy: 'Sistema',
          }));
          const updatedRecords = [...autoRecords, ...freshRecords.filter(
            (r) => !autoRecords.some((ar) => ar.id === r.id)
          )];
          saveAttendanceToStorage(updatedRecords);
        }

        const telegramKey = `afternoon-telegram-${currentDate}`;
        if (!wasAutoTelegramSent(telegramKey)) {
          setAutoTelegramFlag(telegramKey);

          const freshRecords2 = readAttendanceFromStorage();
          const alreadyAbsent = afternoonStudents.filter((s) => {
            if (unregisteredAfternoon.find((u) => u.id === s.id)) return false;
            return freshRecords2.some(
              (r) => r.studentId === s.id && r.date === currentDate && r.status === 'Falta'
            );
          });

          const toNotify = [...unregisteredAfternoon, ...alreadyAbsent];

          toNotify.forEach((student) => {
            if (!student.tutorTelegram) return;
            const lockKey = `${student.id}-${currentDate}-auto-afternoon`;
            if (sendingRef.current.has(lockKey)) return;
            sendingRef.current.add(lockKey);

            const message = buildMessage(
              student, 'Falta', currentDate, schedule.afternoon.closeTime, template
            );
            sendTelegram(student.tutorTelegram, message, student.fullName, 'Falta')
              .finally(() => {
                setTimeout(() => sendingRef.current.delete(lockKey), 15000);
              });
          });
        }
      }
    };

    // Ejecutar inmediatamente al cargar
    runAutoClose();

    // Revisar cada 60 segundos
    const interval = setInterval(runAutoClose, 60000);
    return () => clearInterval(interval);
  // Solo se monta una vez — los datos se leen frescos desde localStorage en cada ejecución
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
