import { useState, useEffect } from 'react';
import type { Student } from '../../../types/index';

const SUPABASE_URL = import.meta.env.VITE_PUBLIC_SUPABASE_URL;

interface BulkWhatsAppModalProps {
  absentStudents: Student[];
  onClose: () => void;
  whatsappTemplate: string;
  currentDate: string;
  schoolPhone: string;
  isSchoolConfigured: boolean;
}

export default function BulkWhatsAppModal({
  absentStudents,
  onClose,
  whatsappTemplate,
  currentDate,
  schoolPhone,
  isSchoolConfigured,
}: BulkWhatsAppModalProps) {
  const [sendingStatus, setSendingStatus] = useState<
    Record<string, 'pending' | 'sending' | 'sent' | 'error' | 'skipped'>
  >({});
  const [errorMessages, setErrorMessages] = useState<Record<string, string>>({});
  const [isSendingAll, setIsSendingAll] = useState(false);

  const studentsWithPhone = absentStudents.filter((s) => s.tutorWhatsApp);
  const studentsWithoutPhone = absentStudents.filter((s) => !s.tutorWhatsApp);

  useEffect(() => {
    const initialStatus: Record<string, 'pending' | 'sending' | 'sent' | 'error' | 'skipped'> = {};
    absentStudents.forEach((s) => {
      initialStatus[s.id] = s.tutorWhatsApp ? 'pending' : 'skipped';
    });
    setSendingStatus(initialStatus);
    setErrorMessages({});
  }, [absentStudents]);

  const buildMessage = (student: Student): string => {
    const dateFormatted = new Date(`${currentDate}T00:00:00`).toLocaleDateString('es-PE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return whatsappTemplate
      .replace('[Nombre del Alumno]', student.fullName)
      .replace('[Grado y Sección]', `${student.grade}° ${student.section}`)
      .replace('[Fecha]', dateFormatted)
      .replace('[Hora]', 'No registrado')
      .replace('[Estado]', 'Falta');
  };

  const sendSmsToStudent = async (student: Student) => {
    if (!student.tutorWhatsApp) return;

    setSendingStatus((prev) => ({ ...prev, [student.id]: 'sending' }));

    try {
      const message = buildMessage(student);
      const response = await fetch(
        `${SUPABASE_URL}/functions/v1/send-whatsapp-twilio`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tutorPhone: student.tutorWhatsApp,
            message,
            studentId: student.id,
            studentName: student.fullName,
            tutorName: student.tutorName,
            attendanceStatus: 'Falta',
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        setSendingStatus((prev) => ({ ...prev, [student.id]: 'sent' }));
      } else {
        setSendingStatus((prev) => ({ ...prev, [student.id]: 'error' }));
        setErrorMessages((prev) => ({ ...prev, [student.id]: data.error || 'Error desconocido' }));
      }
    } catch (err) {
      setSendingStatus((prev) => ({ ...prev, [student.id]: 'error' }));
      setErrorMessages((prev) => ({ ...prev, [student.id]: 'Error de conexión' }));
    }
  };

  const handleSendAll = async () => {
    setIsSendingAll(true);
    for (let i = 0; i < studentsWithPhone.length; i++) {
      const student = studentsWithPhone[i];
      if (sendingStatus[student.id] !== 'sent') {
        await sendSmsToStudent(student);
        if (i < studentsWithPhone.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 800));
        }
      }
    }
    setIsSendingAll(false);
  };

  const sentCount = Object.values(sendingStatus).filter((s) => s === 'sent').length;
  const totalToSend = studentsWithPhone.length;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <i className="ri-message-2-fill text-white text-2xl"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Notificar a Padres por SMS</h3>
              <p className="text-sm text-teal-100">
                {totalToSend} padre{totalToSend !== 1 ? 's' : ''} con número registrado
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSendingAll}
            className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <i className="ri-close-line text-2xl"></i>
          </button>
        </div>

        {/* Progress Bar */}
        {isSendingAll && (
          <div className="px-6 py-4 bg-teal-50 border-b border-teal-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-teal-700">
                Enviando SMS... {sentCount} de {totalToSend}
              </span>
              <span className="text-sm text-teal-600">
                {totalToSend > 0 ? Math.round((sentCount / totalToSend) * 100) : 0}%
              </span>
            </div>
            <div className="w-full bg-teal-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-teal-500 h-full transition-all duration-500"
                style={{ width: `${totalToSend > 0 ? (sentCount / totalToSend) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {studentsWithPhone.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-gray-900">
                  Alumnos Faltantes ({studentsWithPhone.length})
                </h4>
                <button
                  onClick={handleSendAll}
                  disabled={isSendingAll || sentCount === totalToSend}
                  className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer text-sm font-semibold flex items-center gap-2"
                >
                  <i className="ri-send-plane-fill"></i>
                  {isSendingAll ? 'Enviando...' : sentCount === totalToSend ? 'Todos enviados' : 'Enviar SMS a Todos'}
                </button>
              </div>

              <div className="space-y-2">
                {studentsWithPhone.map((student) => {
                  const status = sendingStatus[student.id];
                  return (
                    <div
                      key={student.id}
                      className={`border rounded-lg p-4 transition-all ${
                        status === 'sent'
                          ? 'bg-green-50 border-green-200'
                          : status === 'sending'
                          ? 'bg-teal-50 border-teal-200'
                          : status === 'error'
                          ? 'bg-red-50 border-red-200'
                          : 'bg-white border-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 text-sm font-bold flex-shrink-0">
                            {student.fullName.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">{student.fullName}</p>
                            <p className="text-xs text-gray-500">
                              {student.grade}° {student.section} · Tutor: {student.tutorName}
                            </p>
                            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                              <i className="ri-phone-line"></i>
                              {student.tutorWhatsApp}
                            </p>
                            {status === 'error' && errorMessages[student.id] && (
                              <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                                <i className="ri-error-warning-line"></i>
                                {errorMessages[student.id]}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {(status === 'pending' || status === 'error') && !isSendingAll && (
                            <button
                              onClick={() => sendSmsToStudent(student)}
                              className="px-3 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors cursor-pointer text-xs font-medium whitespace-nowrap flex items-center gap-1"
                            >
                              <i className="ri-message-2-line"></i>
                              {status === 'error' ? 'Reintentar' : 'Enviar SMS'}
                            </button>
                          )}
                          {status === 'sending' && (
                            <div className="flex items-center gap-2 text-teal-600 text-xs font-medium">
                              <div className="w-4 h-4 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                              Enviando...
                            </div>
                          )}
                          {status === 'sent' && (
                            <div className="flex items-center gap-1 text-green-600 text-xs font-semibold">
                              <i className="ri-checkbox-circle-fill text-base"></i>
                              Enviado
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {studentsWithoutPhone.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                <i className="ri-error-warning-line text-orange-500"></i>
                Sin número registrado ({studentsWithoutPhone.length})
              </h4>
              <div className="space-y-2">
                {studentsWithoutPhone.map((student) => (
                  <div
                    key={student.id}
                    className="border border-orange-200 bg-orange-50 rounded-lg p-3 flex items-center gap-3"
                  >
                    <div className="w-9 h-9 bg-orange-100 rounded-full flex items-center justify-center text-orange-700 text-sm font-bold flex-shrink-0">
                      {student.fullName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{student.fullName}</p>
                      <p className="text-xs text-gray-500">
                        {student.grade}° {student.section} · Tutor: {student.tutorName}
                      </p>
                    </div>
                    <span className="text-xs text-orange-600 font-medium whitespace-nowrap">Sin número</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {absentStudents.length === 0 && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-checkbox-circle-fill text-green-500 text-3xl"></i>
              </div>
              <h4 className="text-base font-bold text-gray-900 mb-2">¡No hay alumnos faltantes hoy!</h4>
              <p className="text-sm text-gray-500">Todos los alumnos activos tienen asistencia registrada</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-3">
          <div className="text-xs text-gray-500 flex items-start gap-2">
            <i className="ri-information-line mt-0.5 flex-shrink-0"></i>
            <span>Los SMS se envían directamente al número del tutor vía Twilio.</span>
          </div>
          <button
            onClick={onClose}
            disabled={isSendingAll}
            className="px-5 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors cursor-pointer font-medium whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
