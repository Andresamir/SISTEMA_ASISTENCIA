import { useState, useRef } from 'react';
import QRCode from 'qrcode';
import type { Student } from '../../../types';

interface AddStudentModalProps {
  onClose: () => void;
  onSave: (student: Student) => void;
}

const LEVELS = ['Primaria', 'Secundaria'] as const;
const GRADES = ['1', '2', '3', '4', '5', '6'];
const SECTIONS = ['A', 'B', 'C', 'D'];
const SHIFTS = ['Mañana', 'Tarde'] as const;

type Step = 'form' | 'qr';

export default function AddStudentModal({ onClose, onSave }: AddStudentModalProps) {
  const [step, setStep] = useState<Step>('form');
  const [saving, setSaving] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [newStudent, setNewStudent] = useState<Student | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({
    fullName: '',
    dni: '',
    level: 'Primaria' as 'Primaria' | 'Secundaria',
    grade: '1',
    section: 'A',
    shift: 'Mañana' as 'Mañana' | 'Tarde',
    tutorName: '',
    tutorTelegram: '',
    status: 'Activo' as 'Activo' | 'Inactivo',
  });

  const [errors, setErrors] = useState<Partial<typeof form>>({});

  const validate = () => {
    const e: Partial<typeof form> = {};
    if (!form.fullName.trim()) e.fullName = 'Requerido';
    if (!form.dni.trim() || !/^\d{8}$/.test(form.dni)) e.dni = 'DNI debe tener 8 dígitos';
    if (!form.tutorName.trim()) e.tutorName = 'Requerido';
    if (!form.tutorTelegram.trim()) e.tutorTelegram = 'Requerido';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);

    try {
      const id = `student-${Date.now()}`;
      const qrPayload = JSON.stringify({ id, dni: form.dni, name: form.fullName });
      const dataUrl = await QRCode.toDataURL(qrPayload, {
        width: 320,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });

      const student: Student = {
        id,
        fullName: form.fullName.trim(),
        dni: form.dni.trim(),
        level: form.level,
        grade: form.grade,
        section: form.section,
        shift: form.shift,
        tutorName: form.tutorName.trim(),
        tutorTelegram: form.tutorTelegram.trim(),
        qrCode: qrPayload,
        status: form.status,
        createdAt: new Date().toISOString().split('T')[0],
      };

      setQrDataUrl(dataUrl);
      setNewStudent(student);
      onSave(student);
      setStep('qr');
    } catch (err) {
      console.error('Error generating QR code:', err);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;
    const win = window.open('', '_blank', 'width=600,height=700');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>QR - ${newStudent?.fullName}</title>
          <style>
            body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; font-family: Arial, sans-serif; }
            .card { border: 2px solid #0d9488; border-radius: 16px; padding: 32px 28px; text-align: center; max-width: 320px; }
            .school { font-size: 11px; color: #6b7280; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }
            .title { font-size: 13px; font-weight: 700; color: #0d9488; margin-bottom: 16px; }
            img { width: 220px; height: 220px; display: block; margin: 0 auto 16px; }
            .name { font-size: 16px; font-weight: 700; color: #111827; margin-bottom: 4px; }
            .info { font-size: 12px; color: #6b7280; margin-bottom: 2px; }
            .badge { display: inline-block; margin-top: 12px; background: #f0fdfa; border: 1px solid #99f6e4; color: #0d9488; font-size: 11px; font-weight: 600; padding: 4px 12px; border-radius: 999px; }
            .footer { margin-top: 16px; font-size: 10px; color: #9ca3af; }
          </style>
        </head>
        <body>
          <div class="card">
            <p class="school">Sistema de Asistencia Escolar</p>
            <p class="title">Código QR de Identificación</p>
            <img src="${qrDataUrl}" alt="QR Code" />
            <p class="name">${newStudent?.fullName}</p>
            <p class="info">DNI: ${newStudent?.dni}</p>
            <p class="info">${newStudent?.level} · ${newStudent?.grade}° Grado · Sección ${newStudent?.section}</p>
            <p class="info">Turno: ${newStudent?.shift}</p>
            <p class="info">Tutor: ${newStudent?.tutorName}</p>
            <span class="badge">Alumno Activo</span>
            <p class="footer">Pegar en la agenda escolar del alumno</p>
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 400);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.download = `QR-${newStudent?.fullName?.replace(/\s+/g, '-')}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  const set = (field: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm(p => ({ ...p, [field]: e.target.value }));
    setErrors(p => ({ ...p, [field]: undefined }));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
              <i className={`${step === 'form' ? 'ri-user-add-line' : 'ri-qr-code-line'} text-white text-lg`}></i>
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {step === 'form' ? 'Registrar Nuevo Alumno' : 'QR Generado Exitosamente'}
              </h3>
              <p className="text-xs text-teal-100">
                {step === 'form' ? 'Completa los datos del estudiante' : 'Imprime o descarga el código QR'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        {/* Pasos indicadores */}
        <div className="flex items-center gap-0 px-6 pt-4 pb-2">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${step === 'form' ? 'bg-teal-500 text-white' : 'bg-teal-100 text-teal-600'}`}>
              {step === 'qr' ? <i className="ri-check-line text-sm"></i> : '1'}
            </div>
            <span className="text-xs font-medium text-gray-600">Datos del alumno</span>
          </div>
          <div className="flex-1 h-px bg-gray-200 mx-3"></div>
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${step === 'qr' ? 'bg-teal-500 text-white' : 'bg-gray-100 text-gray-400'}`}>
              2
            </div>
            <span className={`text-xs font-medium ${step === 'qr' ? 'text-gray-700' : 'text-gray-400'}`}>Código QR</span>
          </div>
        </div>

        {/* PASO 1: Formulario */}
        {step === 'form' && (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Nombre completo */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Nombre Completo *</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={set('fullName')}
                  placeholder="Ej: Juan Carlos Pérez García"
                  className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${errors.fullName ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                />
                {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName}</p>}
              </div>

              {/* DNI */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">DNI *</label>
                <input
                  type="text"
                  value={form.dni}
                  onChange={set('dni')}
                  placeholder="12345678"
                  maxLength={8}
                  className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${errors.dni ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                />
                {errors.dni && <p className="text-xs text-red-500 mt-1">{errors.dni}</p>}
              </div>

              {/* Estado */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Estado</label>
                <select
                  value={form.status}
                  onChange={set('status')}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo</option>
                </select>
              </div>

              {/* Nivel */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Nivel *</label>
                <select
                  value={form.level}
                  onChange={set('level')}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  {LEVELS.map(l => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>

              {/* Grado */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Grado *</label>
                <select
                  value={form.grade}
                  onChange={set('grade')}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  {GRADES.map(g => (
                    <option key={g} value={g}>{g}°</option>
                  ))}
                </select>
              </div>

              {/* Sección */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Sección *</label>
                <select
                  value={form.section}
                  onChange={set('section')}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  {SECTIONS.map(s => (
                    <option key={s} value={s}>Sección {s}</option>
                  ))}
                </select>
              </div>

              {/* Turno */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Turno *</label>
                <select
                  value={form.shift}
                  onChange={set('shift')}
                  className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
                >
                  {SHIFTS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Nombre del tutor */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Nombre del Padre / Tutor *</label>
                <input
                  type="text"
                  value={form.tutorName}
                  onChange={set('tutorName')}
                  placeholder="Ej: María García de Pérez"
                  className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${errors.tutorName ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                />
                {errors.tutorName && <p className="text-xs text-red-500 mt-1">{errors.tutorName}</p>}
              </div>

              {/* Telegram del tutor */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Telegram del Tutor (Chat ID) *</label>
                <div className="relative">
                  <div className="w-10 h-10 flex items-center justify-center absolute left-0 top-0 bottom-0">
                    <i className="ri-telegram-line text-blue-500 text-lg"></i>
                  </div>
                  <input
                    type="text"
                    value={form.tutorTelegram}
                    onChange={set('tutorTelegram')}
                    placeholder="123456789 (ID numérico de Telegram)"
                    className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent ${errors.tutorTelegram ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                  />
                </div>
                {errors.tutorTelegram && <p className="text-xs text-red-500 mt-1">{errors.tutorTelegram}</p>}
                <p className="text-xs text-gray-500 mt-1.5 flex items-start gap-1">
                  <i className="ri-information-line text-gray-400 flex-shrink-0 mt-0.5"></i>
                  <span>El Chat ID es un número único de Telegram. El tutor puede obtenerlo enviando <strong>/start</strong> a tu bot de Telegram o usando <strong>@userinfobot</strong></span>
                </p>
              </div>
            </div>

            {/* Info QR + Telegram */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-3">
              <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                <i className="ri-telegram-line text-blue-600 text-lg"></i>
              </div>
              <p className="text-xs text-blue-700">
                Al registrar la asistencia, <strong>se enviará automáticamente un mensaje a Telegram</strong> con el estado del alumno (Presente, Tardanza o Falta) al tutor.
              </p>
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors text-sm font-semibold whitespace-nowrap cursor-pointer disabled:bg-gray-300 flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Generando QR...
                  </>
                ) : (
                  <>
                    <i className="ri-save-line"></i>
                    Guardar y Generar QR
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* PASO 2: QR generado */}
        {step === 'qr' && newStudent && (
          <div className="p-6">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              {/* Vista previa del QR */}
              <div ref={printRef} className="flex-shrink-0 mx-auto md:mx-0">
                <div className="border-2 border-teal-400 rounded-2xl p-5 text-center bg-white shadow-md w-64">
                  <p className="text-xs text-gray-400 uppercase tracking-widest mb-0.5">Sistema de Asistencia</p>
                  <p className="text-xs font-bold text-teal-600 mb-3">Código QR de Identificación</p>
                  <img src={qrDataUrl} alt="QR Code" className="w-44 h-44 mx-auto mb-3" />
                  <p className="text-sm font-bold text-gray-900 leading-tight">{newStudent.fullName}</p>
                  <p className="text-xs text-gray-500 mt-1">DNI: {newStudent.dni}</p>
                  <p className="text-xs text-gray-500">{newStudent.level} · {newStudent.grade}° · Sección {newStudent.section}</p>
                  <p className="text-xs text-gray-500">Turno: {newStudent.shift}</p>
                  <div className="mt-3 bg-teal-50 border border-teal-200 rounded-full px-3 py-1 inline-block">
                    <span className="text-xs font-semibold text-teal-700">Alumno Activo</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-3">Pegar en la agenda escolar</p>
                </div>
              </div>

              {/* Info y acciones */}
              <div className="flex-1 space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <i className="ri-checkbox-circle-fill text-green-600 text-lg"></i>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-green-800">¡Alumno registrado exitosamente!</p>
                    <p className="text-xs text-green-700 mt-0.5">El QR ha sido generado y guardado en el sistema.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Datos registrados</p>
                  <div className="bg-gray-50 rounded-lg p-3 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Nombre:</span>
                      <span className="font-medium text-gray-800">{newStudent.fullName}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">DNI:</span>
                      <span className="font-medium text-gray-800">{newStudent.dni}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Grado:</span>
                      <span className="font-medium text-gray-800">{newStudent.grade}° {newStudent.section} · {newStudent.level}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Turno:</span>
                      <span className="font-medium text-gray-800">{newStudent.shift}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Tutor:</span>
                      <span className="font-medium text-gray-800">{newStudent.tutorName}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Telegram:</span>
                      <span className="font-medium text-gray-800">{newStudent.tutorTelegram}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
                  <i className="ri-printer-line text-amber-600 text-base flex-shrink-0 mt-0.5"></i>
                  <p className="text-xs text-amber-800">
                    <strong>Importante:</strong> Imprime el QR y pégalo en la agenda escolar del alumno para que pueda ser escaneado diariamente.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={handlePrint}
                    className="w-full py-2.5 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors text-sm font-semibold whitespace-nowrap cursor-pointer flex items-center justify-center gap-2"
                  >
                    <i className="ri-printer-line text-base"></i>
                    Imprimir QR
                  </button>
                  <button
                    onClick={handleDownload}
                    className="w-full py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer flex items-center justify-center gap-2"
                  >
                    <i className="ri-download-2-line text-base"></i>
                    Descargar PNG
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full py-2.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}