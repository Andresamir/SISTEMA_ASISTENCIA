import type { Student } from '../../../types/index';

interface ScanResultPanelProps {
  result: {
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
  } | null;
  onDismiss: () => void;
}

export default function ScanResultPanel({ result, onDismiss }: ScanResultPanelProps) {
  if (!result) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 md:p-8 flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-16 md:w-20 h-16 md:h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <i className="ri-qr-scan-2-line text-gray-400 text-2xl md:text-3xl"></i>
        </div>
        <h3 className="text-base md:text-lg font-bold text-gray-900 mb-2">Esperando escaneo</h3>
        <p className="text-xs md:text-sm text-gray-500 text-center max-w-xs">
          Coloca el código QR del alumno frente a la cámara para registrar su asistencia
        </p>
      </div>
    );
  }

  if (result.notFound) {
    return (
      <div className="bg-white rounded-xl border border-red-200 p-6 md:p-8 flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-16 md:w-20 h-16 md:h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <i className="ri-error-warning-line text-red-500 text-2xl md:text-3xl"></i>
        </div>
        <h3 className="text-base md:text-lg font-bold text-red-700 mb-2">Código QR no reconocido</h3>
        <p className="text-xs md:text-sm text-gray-600 text-center max-w-xs mb-6">
          El código escaneado no corresponde a ningún alumno registrado en el sistema
        </p>
        <button
          onClick={onDismiss}
          className="px-4 md:px-5 py-2 md:py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors cursor-pointer font-medium whitespace-nowrap text-sm"
        >
          <i className="ri-close-line mr-2"></i>
          Cerrar
        </button>
      </div>
    );
  }

  if (result.wrongShift) {
    const isShiftMorning = result.wrongShift === 'Mañana';
    const bgColor = isShiftMorning ? 'bg-amber-50' : 'bg-indigo-50';
    const borderColor = isShiftMorning ? 'border-amber-200' : 'border-indigo-200';
    const iconBg = isShiftMorning ? 'bg-amber-100' : 'bg-indigo-100';
    const iconColor = isShiftMorning ? 'text-amber-600' : 'text-indigo-600';
    const textColor = isShiftMorning ? 'text-amber-700' : 'text-indigo-700';
    const buttonBg = isShiftMorning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-500 hover:bg-indigo-600';
    const icon = isShiftMorning ? 'ri-sun-line' : 'ri-moon-line';
    const emoji = isShiftMorning ? '☀️' : '🌙';

    return (
      <div className={`bg-white rounded-xl border ${borderColor} p-6 md:p-8 flex flex-col items-center justify-center min-h-[400px]`}>
        <div className={`w-16 md:w-20 h-16 md:h-20 ${iconBg} rounded-full flex items-center justify-center mb-4`}>
          <i className={`${icon} ${iconColor} text-2xl md:text-3xl`}></i>
        </div>
        <h3 className={`text-base md:text-lg font-bold ${textColor} mb-2 text-center`}>
          {emoji} El alumno es del Turno {result.wrongShift}
        </h3>
        <div className="text-center mb-6">
          <p className="text-sm md:text-base font-semibold text-gray-900 mb-1">{result.student.fullName}</p>
          <p className="text-xs md:text-sm text-gray-600 mb-3">
            {result.student.grade}° {result.student.section} · DNI: {result.student.dni}
          </p>
          <div className={`${bgColor} border ${borderColor} rounded-lg p-3 md:p-4 max-w-sm`}>
            <p className="text-xs md:text-sm text-gray-700 font-medium">
              ⚠️ No se registró asistencia
            </p>
            <p className="text-xs text-gray-600 mt-2">
              Este alumno pertenece al turno {result.wrongShift} y no puede registrarse en el horario actual.
            </p>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className={`px-4 md:px-5 py-2 md:py-2.5 ${buttonBg} text-white rounded-lg transition-colors cursor-pointer font-medium whitespace-nowrap text-sm`}
        >
          <i className="ri-close-line mr-2"></i>
          Cerrar
        </button>
      </div>
    );
  }

  if (result.alreadyRegistered) {
    return (
      <div className="bg-white rounded-xl border border-orange-200 p-6 md:p-8 flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-16 md:w-20 h-16 md:h-20 bg-orange-100 rounded-full flex items-center justify-center mb-4">
          <i className="ri-information-line text-orange-500 text-2xl md:text-3xl"></i>
        </div>
        <h3 className="text-base md:text-lg font-bold text-orange-700 mb-2">Ya registrado hoy</h3>
        <div className="text-center mb-6">
          <p className="text-sm md:text-base font-semibold text-gray-900 mb-1">{result.student.fullName}</p>
          <p className="text-xs md:text-sm text-gray-600">
            {result.student.grade}° {result.student.section} · DNI: {result.student.dni}
          </p>
          <p className="text-xs md:text-sm text-gray-500 mt-3">
            Este alumno ya tiene asistencia registrada el día de hoy
          </p>
        </div>
        <button
          onClick={onDismiss}
          className="px-4 md:px-5 py-2 md:py-2.5 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors cursor-pointer font-medium whitespace-nowrap text-sm"
        >
          <i className="ri-close-line mr-2"></i>
          Cerrar
        </button>
      </div>
    );
  }

  const getStatusStyle = () => {
    if (result.status === 'Presente') return { bg: 'bg-green-100', text: 'text-green-700', icon: 'ri-checkbox-circle-fill', iconColor: 'text-green-500', label: '✓ Asistencia Registrada' };
    if (result.status === 'Tardanza') return { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: 'ri-error-warning-fill', iconColor: 'text-yellow-500', label: '⚠ Tardanza Registrada' };
    return { bg: 'bg-red-100', text: 'text-red-700', icon: 'ri-close-circle-fill', iconColor: 'text-red-500', label: '✗ Falta Registrada' };
  };

  const style = getStatusStyle();

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden min-h-[400px] flex flex-col">
      <div className={`${style.bg} px-4 md:px-6 py-3 md:py-4 border-b border-gray-200`}>
        <div className="flex items-center gap-3">
          <div className="w-10 md:w-12 h-10 md:h-12 bg-white rounded-full flex items-center justify-center flex-shrink-0">
            <i className={`${style.icon} ${style.iconColor} text-xl md:text-2xl`}></i>
          </div>
          <div>
            <h3 className={`text-base md:text-lg font-bold ${style.text}`}>{style.label}</h3>
            <p className="text-xs md:text-sm text-gray-600">
              {result.time} · {new Date(result.date + 'T00:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' })}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-6 flex-1 flex flex-col">
        <div className="flex items-center gap-3 md:gap-4 mb-4">
          <div className="w-12 md:w-16 h-12 md:h-16 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 text-lg md:text-2xl font-bold flex-shrink-0">
            {result.student.fullName.charAt(0)}
          </div>
          <div>
            <h4 className="text-base md:text-lg font-bold text-gray-900">{result.student.fullName}</h4>
            <p className="text-xs md:text-sm text-gray-600">{result.student.grade}° {result.student.section}</p>
            <p className="text-xs text-gray-400 mt-0.5">DNI: {result.student.dni}</p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-3 md:p-4 space-y-2 text-xs md:text-sm mb-4">
          <div className="flex items-center gap-2 text-gray-700">
            <i className="ri-parent-line text-gray-400"></i>
            <span className="font-medium">Tutor:</span>
            <span>{result.student.tutorName}</span>
          </div>
          {result.student.tutorTelegram && (
            <div className="flex items-center gap-2 text-gray-700">
              <i className="ri-telegram-line text-gray-400"></i>
              <span className="font-medium">Telegram:</span>
              <span>{result.student.tutorTelegram}</span>
            </div>
          )}
        </div>

        {/* Estado del envío de Telegram */}
        {result.telegramSent && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
            <i className="ri-checkbox-circle-fill text-green-500 text-base flex-shrink-0 mt-0.5"></i>
            <div className="flex-1">
              <p className="text-xs font-bold text-green-700 mb-1">Mensaje enviado automáticamente</p>
              <p className="text-xs text-green-600">
                Se notificó al padre por Telegram sobre el registro de asistencia.
              </p>
            </div>
          </div>
        )}

        {result.telegramError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <i className="ri-error-warning-line text-red-500 text-base flex-shrink-0 mt-0.5"></i>
            <div className="flex-1">
              <p className="text-xs font-bold text-red-700 mb-1">Error al enviar mensaje</p>
              <p className="text-xs text-red-600">
                {result.telegramError}
              </p>
            </div>
          </div>
        )}

        {result.noTelegram && (
          <div className="mb-4 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-2">
            <i className="ri-information-line text-orange-500 text-base flex-shrink-0 mt-0.5"></i>
            <div className="flex-1">
              <p className="text-xs font-bold text-orange-700 mb-1">Sin Telegram registrado</p>
              <p className="text-xs text-orange-600">
                Este alumno no tiene un Chat ID de Telegram configurado para el tutor.
              </p>
            </div>
          </div>
        )}

        <button
          onClick={onDismiss}
          className="mt-auto w-full px-3 md:px-4 py-2 md:py-2.5 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors cursor-pointer font-medium whitespace-nowrap text-sm"
        >
          <i className="ri-check-line mr-2"></i>
          Continuar escaneando
        </button>
      </div>
    </div>
  );
}