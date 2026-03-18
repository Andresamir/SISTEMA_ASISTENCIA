import { useState, useCallback } from 'react';
import type { Student, AttendanceRecord } from '../../../types/index';

interface NotifyModalProps {
  students: Student[];
  onClose: () => void;
  whatsappTemplate: string;
  currentDate: string;
  attendanceRecords: AttendanceRecord[];
}

export default function NotifyModal({
  students,
  onClose,
  whatsappTemplate,
  currentDate,
  attendanceRecords,
}: NotifyModalProps) {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentCount, setSentCount] = useState(0);

  const studentsWithPhone = students.filter((s) => s.tutorWhatsApp);
  const studentsWithoutPhone = students.filter((s) => !s.tutorWhatsApp);

  const getStudentRecord = useCallback(
    (studentId: string): AttendanceRecord | undefined =>
      attendanceRecords.find((r) => r.studentId === studentId),
    [attendanceRecords]
  );

  const buildMessage = useCallback(
    (student: Student): string => {
      const record = getStudentRecord(student.id);
      const dateFormatted = new Date(`${currentDate}T00:00:00`).toLocaleDateString('es-PE', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      const hora = record?.time ?? 'No registrado';
      const estado = record?.status ?? 'Falta';

      return whatsappTemplate
        .replace('[Nombre del Alumno]', student.fullName)
        .replace('[Grado y Sección]', `${student.grade}° ${student.section}`)
        .replace('[Fecha]', dateFormatted)
        .replace('[Hora]', hora)
        .replace('[Estado]', estado);
    },
    [currentDate, whatsappTemplate, getStudentRecord]
  );

  const handleSendAll = useCallback(() => {
    if (studentsWithPhone.length === 0) return;
    setSending(true);
    setSentCount(0);

    studentsWithPhone.forEach((student, index) => {
      setTimeout(() => {
        const clean = student.tutorWhatsApp!.replace(/\D/g, '');
        let phone = clean;
        if (phone.length === 9) phone = '51' + phone;
        const message = buildMessage(student);
        const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
        setSentCount((prev) => {
          const next = prev + 1;
          if (next === studentsWithPhone.length) {
            setSending(false);
            setSent(true);
          }
          return next;
        });
      }, index * 600);
    });
  }, [studentsWithPhone, buildMessage]);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">

        {/* Header */}
        <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <i className="ri-whatsapp-fill text-white text-2xl"></i>
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Notificar por WhatsApp</h3>
              <p className="text-sm text-teal-100">
                {studentsWithPhone.length} padre{studentsWithPhone.length !== 1 ? 's' : ''} con número registrado
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-2xl"></i>
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* Resumen */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-teal-700">{studentsWithPhone.length}</p>
              <p className="text-xs text-teal-600 mt-1">Con número registrado</p>
            </div>
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-orange-600">{studentsWithoutPhone.length}</p>
              <p className="text-xs text-orange-500 mt-1">Sin número</p>
            </div>
          </div>

          {/* Lista de alumnos con estado y hora */}
          {students.length > 0 && (
            <div className="border border-gray-200 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
              {students.map((student, i) => {
                const record = getStudentRecord(student.id);
                const estado = record?.status ?? 'Falta';
                const hora = record?.time ?? '--:--';
                const estadoColor =
                  estado === 'Tardanza'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700';
                return (
                  <div
                    key={student.id}
                    className={`px-4 py-3 flex items-center gap-3 ${i !== 0 ? 'border-t border-gray-100' : ''} ${
                      !student.tutorWhatsApp ? 'bg-orange-50' : 'bg-white'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                        !student.tutorWhatsApp ? 'bg-orange-100 text-orange-700' : 'bg-teal-100 text-teal-700'
                      }`}
                    >
                      {student.fullName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{student.fullName}</p>
                      <p className="text-xs text-gray-500">
                        {student.grade}° {student.section} · Hora: <strong>{hora}</strong>
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${estadoColor}`}>
                        {estado}
                      </span>
                      {student.tutorWhatsApp ? (
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <i className="ri-phone-line text-teal-500"></i>
                          {student.tutorWhatsApp}
                        </span>
                      ) : (
                        <span className="text-xs text-orange-500 font-medium">Sin número</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Vista previa del mensaje */}
          {studentsWithPhone.length > 0 && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                <i className="ri-eye-line"></i> Vista previa del mensaje
              </p>
              <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">
                {buildMessage(studentsWithPhone[0])}
              </p>
              {studentsWithPhone.length > 1 && (
                <p className="text-xs text-gray-400 mt-2 italic">
                  * Cada padre recibe el mensaje con el nombre, hora y estado de su hijo.
                </p>
              )}
            </div>
          )}

          {/* Progreso */}
          {sending && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-teal-700">Abriendo WhatsApp...</span>
                <span className="text-teal-600 font-bold">{sentCount} / {studentsWithPhone.length}</span>
              </div>
              <div className="w-full bg-teal-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-teal-500 h-full transition-all duration-500"
                  style={{ width: `${studentsWithPhone.length > 0 ? (sentCount / studentsWithPhone.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          )}

          {/* Éxito */}
          {sent && (
            <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 flex items-center gap-3">
              <i className="ri-checkbox-circle-fill text-green-500 text-xl flex-shrink-0"></i>
              <p className="text-sm font-semibold text-green-700">
                ¡Listo! Se abrió WhatsApp para los {studentsWithPhone.length} padres.
              </p>
            </div>
          )}

          {/* Botones */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={onClose}
              className="flex-1 px-5 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-colors cursor-pointer font-medium text-sm whitespace-nowrap"
            >
              Cerrar
            </button>
            {!sent && studentsWithPhone.length > 0 && (
              <button
                onClick={handleSendAll}
                disabled={sending}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors cursor-pointer font-bold text-sm whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Enviando...
                  </>
                ) : (
                  <>
                    <i className="ri-whatsapp-fill text-lg"></i>
                    Enviar a todos ({studentsWithPhone.length})
                  </>
                )}
              </button>
            )}
            {sent && (
              <button
                onClick={handleSendAll}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-gray-200 text-gray-600 rounded-xl hover:bg-gray-300 transition-colors cursor-pointer font-medium text-sm whitespace-nowrap"
              >
                <i className="ri-refresh-line"></i>
                Reenviar a todos
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
