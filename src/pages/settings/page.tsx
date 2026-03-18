import { useState, useEffect } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import { useScheduleConfig } from '../../hooks/useScheduleConfig';
import { useWhatsAppTemplate } from '../../hooks/useWhatsAppTemplate';
import { useSchoolConfig } from '../../hooks/useSchoolConfig';
import { useAttendanceStore } from '../../hooks/useAttendanceStore';
import { useStudentsStore } from '../../hooks/useStudentsStore';

export default function Settings() {
  const { config: scheduleConfig, setConfig: setScheduleConfig } = useScheduleConfig();
  const { template: whatsappTemplate, setTemplate: setWhatsappTemplate } = useWhatsAppTemplate();
  const { config: schoolConfig, setConfig: setSchoolConfig, isConfigured } = useSchoolConfig();
  const { records, clearAllRecords } = useAttendanceStore();
  const { students, clearAllStudents } = useStudentsStore();

  const [schedule, setSchedule] = useState(scheduleConfig);
  const [messageTemplate, setMessageTemplate] = useState(whatsappTemplate);
  const [telegramEnabled, setTelegramEnabled] = useState(true);
  const [telegramBotToken, setTelegramBotToken] = useState(schoolConfig.telegramBotToken);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showTemplateSuccess, setShowTemplateSuccess] = useState(false);
  const [showTelegramSuccess, setShowTelegramSuccess] = useState(false);
  const [telegramError, setTelegramError] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showClearSuccess, setShowClearSuccess] = useState(false);
  const [showClearStudentsConfirm, setShowClearStudentsConfirm] = useState(false);
  const [showClearStudentsSuccess, setShowClearStudentsSuccess] = useState(false);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const [showClearAllSuccess, setShowClearAllSuccess] = useState(false);

  useEffect(() => { setSchedule(scheduleConfig); }, [scheduleConfig]);
  useEffect(() => { setMessageTemplate(whatsappTemplate); }, [whatsappTemplate]);
  useEffect(() => { setTelegramBotToken(schoolConfig.telegramBotToken); }, [schoolConfig.telegramBotToken]);

  const handleSaveSchedule = () => {
    setScheduleConfig(schedule);
    setShowSuccessMessage(true);
    setTimeout(() => setShowSuccessMessage(false), 3000);
  };

  const handleSaveTemplate = () => {
    setWhatsappTemplate(messageTemplate);
    setShowTemplateSuccess(true);
    setTimeout(() => setShowTemplateSuccess(false), 3000);
  };

  const validateTelegramToken = (token: string): boolean => {
    // Telegram bot tokens have format: 123456789:ABCdefGHIjklMNOpqrsTUVwxyz
    const tokenRegex = /^\d{8,10}:[A-Za-z0-9_-]{35}$/;
    return tokenRegex.test(token.trim());
  };

  const handleSaveTelegramToken = () => {
    const trimmedToken = telegramBotToken.trim();
    if (!validateTelegramToken(trimmedToken)) {
      setTelegramError('El token debe tener el formato: 123456789:ABCdefGHIjklMNOpqrsTUVwxyz');
      return;
    }
    setSchoolConfig({ telegramBotToken: trimmedToken });
    setTelegramError('');
    setShowTelegramSuccess(true);
    setTimeout(() => setShowTelegramSuccess(false), 3000);
  };

  const handleClearAllAttendance = () => {
    clearAllRecords();
    setShowClearConfirm(false);
    setShowClearSuccess(true);
    setTimeout(() => setShowClearSuccess(false), 4000);
  };

  const handleClearAllStudents = () => {
    clearAllStudents();
    clearAllRecords();
    setShowClearStudentsConfirm(false);
    setShowClearStudentsSuccess(true);
    setTimeout(() => setShowClearStudentsSuccess(false), 4000);
  };

  const handleClearEverything = () => {
    clearAllStudents();
    clearAllRecords();
    setShowClearAllConfirm(false);
    setShowClearAllSuccess(true);
    setTimeout(() => setShowClearAllSuccess(false), 4000);
  };

  return (
    <MainLayout title="Configuración" subtitle="Ajusta los parámetros del sistema">
      <div className="max-w-4xl mx-auto space-y-4 md:space-y-6">

        {showSuccessMessage && (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 md:px-5 py-3 md:py-4 flex items-center gap-3">
            <div className="w-8 md:w-10 h-8 md:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <i className="ri-checkbox-circle-fill text-green-600 text-lg md:text-xl"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs md:text-sm font-medium text-green-900">Horarios guardados correctamente</p>
              <p className="text-xs text-green-700 mt-0.5">Los cambios se aplicarán en el control de asistencia</p>
            </div>
          </div>
        )}

        {showTemplateSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 md:px-5 py-3 md:py-4 flex items-center gap-3">
            <div className="w-8 md:w-10 h-8 md:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <i className="ri-checkbox-circle-fill text-green-600 text-lg md:text-xl"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs md:text-sm font-medium text-green-900">Plantilla guardada correctamente</p>
              <p className="text-xs text-green-700 mt-0.5">Se usará en las notificaciones de Telegram</p>
            </div>
          </div>
        )}

        {showTelegramSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 md:px-5 py-3 md:py-4 flex items-center gap-3">
            <div className="w-8 md:w-10 h-8 md:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <i className="ri-checkbox-circle-fill text-green-600 text-lg md:text-xl"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs md:text-sm font-medium text-green-900">Token guardado correctamente</p>
              <p className="text-xs text-green-700 mt-0.5">El bot de Telegram está listo para enviar notificaciones</p>
            </div>
          </div>
        )}

        {showClearSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 md:px-5 py-3 md:py-4 flex items-center gap-3">
            <div className="w-8 md:w-10 h-8 md:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <i className="ri-checkbox-circle-fill text-green-600 text-lg md:text-xl"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs md:text-sm font-medium text-green-900">Asistencias eliminadas correctamente</p>
              <p className="text-xs text-green-700 mt-0.5">Todos los registros han sido borrados.</p>
            </div>
          </div>
        )}

        {showClearStudentsSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 md:px-5 py-3 md:py-4 flex items-center gap-3">
            <div className="w-8 md:w-10 h-8 md:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <i className="ri-checkbox-circle-fill text-green-600 text-lg md:text-xl"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs md:text-sm font-medium text-green-900">Alumnos y asistencias eliminados correctamente</p>
              <p className="text-xs text-green-700 mt-0.5">El sistema está limpio y listo para el nuevo alumnado.</p>
            </div>
          </div>
        )}

        {showClearAllSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-xl px-4 md:px-5 py-3 md:py-4 flex items-center gap-3">
            <div className="w-8 md:w-10 h-8 md:h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <i className="ri-checkbox-circle-fill text-green-600 text-lg md:text-xl"></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs md:text-sm font-medium text-green-900">Todo el sistema ha sido reiniciado</p>
              <p className="text-xs text-green-700 mt-0.5">Alumnos, asistencias e informes están completamente limpios.</p>
            </div>
          </div>
        )}

        {/* Horarios - Turno Mañana */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6">
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <i className="ri-sun-line text-amber-600 text-xl"></i>
            </div>
            <div>
              <h3 className="text-base md:text-lg font-bold text-gray-900">Horario Turno Mañana</h3>
              <p className="text-xs text-gray-500">Configuración para alumnos del turno matutino</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
                  Límite de Presente
                </span>
              </label>
              <input type="time" value={schedule.morning.punctualityLimit}
                onChange={(e) => setSchedule({ ...schedule, morning: { ...schedule.morning, punctualityLimit: e.target.value } })}
                className="w-full px-4 py-2.5 text-sm border border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 bg-green-50" />
              <p className="text-xs text-green-600 mt-1 font-medium">Hasta aquí → ✅ Presente</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-500 inline-block"></span>
                  Límite de Tardanza
                </span>
              </label>
              <input type="time" value={schedule.morning.lateLimit}
                onChange={(e) => setSchedule({ ...schedule, morning: { ...schedule.morning, lateLimit: e.target.value } })}
                className="w-full px-4 py-2.5 text-sm border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 bg-yellow-50" />
              <p className="text-xs text-yellow-600 mt-1 font-medium">Hasta aquí → ⏰ Tardanza</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 inline-block"></span>
                  Hora de Falta Automática
                </span>
              </label>
              <input type="time" value={schedule.morning.closeTime}
                onChange={(e) => setSchedule({ ...schedule, morning: { ...schedule.morning, closeTime: e.target.value } })}
                className="w-full px-4 py-2.5 text-sm border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 bg-red-50" />
              <p className="text-xs text-red-600 mt-1 font-medium">Desde aquí → ❌ Falta automática</p>
            </div>
          </div>
          <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-xs font-semibold text-amber-800 mb-2">Resumen de rangos — Turno Mañana:</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-2 bg-green-100 rounded-lg px-3 py-2">
                <i className="ri-checkbox-circle-fill text-green-600"></i>
                <div>
                  <p className="text-xs font-bold text-green-800">Presente</p>
                  <p className="text-xs text-green-700">Hasta las {schedule.morning.punctualityLimit}</p>
                </div>
              </div>
              <div className="flex-1 flex items-center gap-2 bg-yellow-100 rounded-lg px-3 py-2">
                <i className="ri-time-fill text-yellow-600"></i>
                <div>
                  <p className="text-xs font-bold text-yellow-800">Tardanza</p>
                  <p className="text-xs text-yellow-700">{schedule.morning.punctualityLimit} – {schedule.morning.lateLimit}</p>
                </div>
              </div>
              <div className="flex-1 flex items-center gap-2 bg-red-100 rounded-lg px-3 py-2">
                <i className="ri-close-circle-fill text-red-600"></i>
                <div>
                  <p className="text-xs font-bold text-red-800">Falta Automática</p>
                  <p className="text-xs text-red-700">Desde las {schedule.morning.closeTime}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Horarios - Turno Tarde */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6">
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <i className="ri-moon-line text-indigo-600 text-xl"></i>
            </div>
            <div>
              <h3 className="text-base md:text-lg font-bold text-gray-900">Horario Turno Tarde</h3>
              <p className="text-xs text-gray-500">Configuración para alumnos del turno vespertino</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
                  Límite de Presente
                </span>
              </label>
              <input type="time" value={schedule.afternoon.punctualityLimit}
                onChange={(e) => setSchedule({ ...schedule, afternoon: { ...schedule.afternoon, punctualityLimit: e.target.value } })}
                className="w-full px-4 py-2.5 text-sm border border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 bg-green-50" />
              <p className="text-xs text-green-600 mt-1 font-medium">Hasta aquí → ✅ Presente</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-500 inline-block"></span>
                  Límite de Tardanza
                </span>
              </label>
              <input type="time" value={schedule.afternoon.lateLimit}
                onChange={(e) => setSchedule({ ...schedule, afternoon: { ...schedule.afternoon, lateLimit: e.target.value } })}
                className="w-full px-4 py-2.5 text-sm border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 bg-yellow-50" />
              <p className="text-xs text-yellow-600 mt-1 font-medium">Hasta aquí → ⏰ Tardanza</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 inline-block"></span>
                  Hora de Falta Automática
                </span>
              </label>
              <input type="time" value={schedule.afternoon.closeTime}
                onChange={(e) => setSchedule({ ...schedule, afternoon: { ...schedule.afternoon, closeTime: e.target.value } })}
                className="w-full px-4 py-2.5 text-sm border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 bg-red-50" />
              <p className="text-xs text-red-600 mt-1 font-medium">Desde aquí → ❌ Falta automática</p>
            </div>
          </div>
          <div className="mt-4 p-3 bg-indigo-50 rounded-lg border border-indigo-200">
            <p className="text-xs font-semibold text-indigo-800 mb-2">Resumen de rangos — Turno Tarde:</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-2 bg-green-100 rounded-lg px-3 py-2">
                <i className="ri-checkbox-circle-fill text-green-600"></i>
                <div>
                  <p className="text-xs font-bold text-green-800">Presente</p>
                  <p className="text-xs text-green-700">Hasta las {schedule.afternoon.punctualityLimit}</p>
                </div>
              </div>
              <div className="flex-1 flex items-center gap-2 bg-yellow-100 rounded-lg px-3 py-2">
                <i className="ri-time-fill text-yellow-600"></i>
                <div>
                  <p className="text-xs font-bold text-yellow-800">Tardanza</p>
                  <p className="text-xs text-yellow-700">{schedule.afternoon.punctualityLimit} – {schedule.afternoon.lateLimit}</p>
                </div>
              </div>
              <div className="flex-1 flex items-center gap-2 bg-red-100 rounded-lg px-3 py-2">
                <i className="ri-close-circle-fill text-red-600"></i>
                <div>
                  <p className="text-xs font-bold text-red-800">Falta Automática</p>
                  <p className="text-xs text-red-700">Desde las {schedule.afternoon.closeTime}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Botón guardar horarios */}
        <div className="flex justify-end">
          <button onClick={handleSaveSchedule}
            className="w-full sm:w-auto px-6 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors whitespace-nowrap cursor-pointer text-sm font-medium">
            Guardar Horarios
          </button>
        </div>

        {/* Configuración de Telegram Bot */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6">
            <div className="flex-1">
              <h3 className="text-base md:text-lg font-bold text-gray-900">Configuración de Telegram Bot</h3>
              <p className="text-xs md:text-sm text-gray-500 mt-1">Token del bot que enviará las notificaciones automáticas</p>
            </div>
            {isConfigured && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg flex-shrink-0">
                <i className="ri-checkbox-circle-fill text-green-600 text-sm"></i>
                <span className="text-xs font-medium text-green-700">Configurado</span>
              </div>
            )}
          </div>

          {/* Guía de configuración */}
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <i className="ri-information-fill text-blue-600 text-lg"></i>
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-blue-900 mb-2">¿Cómo obtener el Token del Bot?</h4>
                <ol className="text-xs text-blue-700 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">1.</span>
                    <span>Abre Telegram y busca <strong>@BotFather</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">2.</span>
                    <span>Envía el comando <code className="bg-blue-100 px-1.5 py-0.5 rounded">/newbot</code> y sigue las instrucciones</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">3.</span>
                    <span>BotFather te dará un token como: <code className="bg-blue-100 px-1.5 py-0.5 rounded">123456789:ABCdefGHI...</code></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">4.</span>
                    <span>Copia ese token y pégalo aquí abajo</span>
                  </li>
                </ol>
              </div>
            </div>
          </div>

          {/* Guía para obtener Chat ID */}
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <i className="ri-user-search-fill text-amber-600 text-lg"></i>
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-amber-900 mb-2">¿Cómo obtener el Chat ID del tutor?</h4>
                <ol className="text-xs text-amber-700 space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">1.</span>
                    <span>El tutor debe buscar tu bot en Telegram y enviarle <code className="bg-amber-100 px-1.5 py-0.5 rounded">/start</code></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">2.</span>
                    <span>Abre esta URL en tu navegador (reemplaza TOKEN con tu token):</span>
                  </li>
                  <li className="ml-6">
                    <code className="text-xs bg-amber-100 px-2 py-1 rounded block break-all">
                      https://api.telegram.org/botTOKEN/getUpdates
                    </code>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">3.</span>
                    <span>
                      Busca el número en{' '}
                      <code className="bg-amber-100 px-1.5 py-0.5 rounded">{'"chat":{"id":123456789}'}</code> — ese es el Chat ID
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="font-bold flex-shrink-0">4.</span>
                    <span>Guarda ese número en el perfil del alumno (campo "Telegram del Tutor")</span>
                  </li>
                </ol>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Token del Bot de Telegram
              <span className="text-red-500 ml-1">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <i className="ri-telegram-fill text-teal-600 text-lg"></i>
              </div>
              <input
                type="text"
                value={telegramBotToken}
                onChange={(e) => { setTelegramBotToken(e.target.value); setTelegramError(''); }}
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                className={`w-full pl-12 pr-4 py-3 text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 resize-none ${
                  telegramError ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
            </div>
            {telegramError && (
              <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                <i className="ri-error-warning-line"></i>
                {telegramError}
              </p>
            )}
          </div>
          {schoolConfig.telegramBotToken && (
            <div className="mt-4 p-3 md:p-4 bg-teal-50 border border-teal-200 rounded-lg">
              <p className="text-xs md:text-sm font-medium text-teal-900 mb-1">Token configurado actualmente</p>
              <p className="text-xs md:text-sm font-mono text-teal-700 break-all">
                {schoolConfig.telegramBotToken.substring(0, 20)}...
              </p>
            </div>
          )}
          <div className="mt-4 md:mt-6 flex justify-end">
            <button
              onClick={handleSaveTelegramToken}
              disabled={!telegramBotToken.trim()}
              className="w-full sm:w-auto px-6 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors whitespace-nowrap cursor-pointer text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Guardar Token
            </button>
          </div>
        </div>

        {/* Plantilla de mensaje */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 md:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6">
            <div className="flex-1">
              <h3 className="text-base md:text-lg font-bold text-gray-900">Notificaciones Telegram</h3>
              <p className="text-xs md:text-sm text-gray-500 mt-1">Envío automático de mensajes a tutores vía Telegram</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input type="checkbox" checked={telegramEnabled}
                onChange={(e) => setTelegramEnabled(e.target.checked)} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-500"></div>
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Plantilla de Mensaje</label>
            <textarea
              value={messageTemplate}
              onChange={(e) => setMessageTemplate(e.target.value)}
              rows={4}
              maxLength={500}
              className="w-full px-4 py-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 resize-none"
              placeholder="Escribe el mensaje que se enviará..."
            />
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-gray-500">Variables: [Nombre del Alumno], [Grado y Sección], [Fecha], [Hora], [Estado]</p>
              <p className="text-xs text-gray-500">{messageTemplate.length}/500</p>
            </div>
          </div>
          <div className="mt-4 md:mt-6 flex justify-end">
            <button onClick={handleSaveTemplate}
              className="w-full sm:w-auto px-6 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors whitespace-nowrap cursor-pointer text-sm font-medium">
              Guardar Configuración
            </button>
          </div>
        </div>

        {/* Zona de Peligro */}
        <div className="bg-white rounded-xl border-2 border-red-200 p-4 md:p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <i className="ri-alert-fill text-red-600 text-lg"></i>
            </div>
            <div>
              <h3 className="text-base md:text-lg font-bold text-red-700">Zona de Peligro</h3>
              <p className="text-xs text-red-500">Acciones irreversibles — úsalas con cuidado</p>
            </div>
          </div>

          <div className="space-y-3">
            {/* Borrar asistencias */}
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-red-800">Borrar todos los registros de asistencia</p>
                <p className="text-xs text-red-600 mt-1">
                  Elimina todos los registros de asistencia. Los alumnos se mantienen.
                  {records.length > 0 && <span className="ml-1 font-bold">({records.length} registros)</span>}
                </p>
              </div>
              <button
                onClick={() => setShowClearConfirm(true)}
                disabled={records.length === 0}
                className="flex-shrink-0 px-5 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors whitespace-nowrap cursor-pointer text-sm font-medium flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <i className="ri-delete-bin-line"></i>
                Borrar Asistencias
              </button>
            </div>

            {/* Borrar alumnos */}
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-red-800">Borrar todos los alumnos</p>
                <p className="text-xs text-red-600 mt-1">
                  Elimina todos los alumnos y sus asistencias. El sistema quedará listo para nuevo alumnado.
                  {students.length > 0 && <span className="ml-1 font-bold">({students.length} alumnos)</span>}
                </p>
              </div>
              <button
                onClick={() => setShowClearStudentsConfirm(true)}
                disabled={students.length === 0}
                className="flex-shrink-0 px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap cursor-pointer text-sm font-medium flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <i className="ri-user-unfollow-line"></i>
                Borrar Alumnos
              </button>
            </div>

            {/* Borrar todo */}
            <div className="p-4 bg-red-100 border-2 border-red-300 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-red-900">⚠ Reiniciar todo el sistema</p>
                <p className="text-xs text-red-700 mt-1">
                  Borra absolutamente todo: alumnos, asistencias e informes. El sistema vuelve a cero.
                </p>
              </div>
              <button
                onClick={() => setShowClearAllConfirm(true)}
                className="flex-shrink-0 px-5 py-2.5 bg-red-700 text-white rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap cursor-pointer text-sm font-bold flex items-center gap-2"
              >
                <i className="ri-restart-line"></i>
                Reiniciar Todo
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Modal: borrar asistencias */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="ri-delete-bin-fill text-red-600 text-2xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">¿Borrar todas las asistencias?</h3>
                <p className="text-sm text-gray-500 mt-0.5">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-700">
                Se eliminarán <strong>todos los {records.length} registros</strong> de asistencia. Los alumnos no se verán afectados.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowClearConfirm(false)}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer text-sm font-medium whitespace-nowrap">
                Cancelar
              </button>
              <button onClick={handleClearAllAttendance}
                className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors cursor-pointer text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2">
                <i className="ri-delete-bin-line"></i>
                Sí, borrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: borrar alumnos */}
      {showClearStudentsConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="ri-user-unfollow-fill text-red-600 text-2xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">¿Borrar todos los alumnos?</h3>
                <p className="text-sm text-gray-500 mt-0.5">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-700">
                Se eliminarán <strong>los {students.length} alumnos</strong> y <strong>todos sus registros de asistencia</strong>. El sistema quedará completamente limpio.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowClearStudentsConfirm(false)}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer text-sm font-medium whitespace-nowrap">
                Cancelar
              </button>
              <button onClick={handleClearAllStudents}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors cursor-pointer text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2">
                <i className="ri-user-unfollow-line"></i>
                Sí, borrar alumnos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: reiniciar todo */}
      {showClearAllConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <i className="ri-restart-line text-red-700 text-2xl"></i>
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">¿Reiniciar todo el sistema?</h3>
                <p className="text-sm text-gray-500 mt-0.5">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-700">
                Se borrarán <strong>todos los alumnos ({students.length})</strong>, <strong>todos los registros de asistencia ({records.length})</strong> e informes. El sistema volverá a cero.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowClearAllConfirm(false)}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer text-sm font-medium whitespace-nowrap">
                Cancelar
              </button>
              <button onClick={handleClearEverything}
                className="flex-1 px-4 py-3 bg-red-700 text-white rounded-xl hover:bg-red-800 transition-colors cursor-pointer text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2">
                <i className="ri-restart-line"></i>
                Sí, reiniciar todo
              </button>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}