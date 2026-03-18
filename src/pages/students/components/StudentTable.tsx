import { useState } from 'react';
import type { Student } from '../../../types';
import QRCode from 'qrcode';
import StudentIDCard from './StudentIDCard';

interface StudentTableProps {
  students: Student[];
  onUpdate: (id: string, updates: Partial<Student>) => void;
  onDelete: (id: string) => void;
}

const LEVELS = ['Primaria', 'Secundaria'] as const;
const GRADES = ['1', '2', '3', '4', '5', '6'];
const SECTIONS = ['A', 'B', 'C', 'D'];
const SHIFTS = ['Mañana', 'Tarde'] as const;

export default function StudentTable({ students, onUpdate, onDelete }: StudentTableProps) {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showIDCard, setShowIDCard] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Student>>({});
  const [editErrors, setEditErrors] = useState<Partial<Record<keyof Student, string>>>({});
  const [editSaving, setEditSaving] = useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const handleShowQR = async (student: Student) => {
    setSelectedStudent(student);
    const qrData = JSON.stringify({ id: student.id, dni: student.dni, name: student.fullName });
    const dataUrl = await QRCode.toDataURL(qrData, {
      width: 320,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    setQrDataUrl(dataUrl);
    setShowQRModal(true);
  };

  const handleShowIDCard = (student: Student) => {
    setSelectedStudent(student);
    setShowIDCard(true);
  };

  const handleDownloadQR = () => {
    const link = document.createElement('a');
    link.download = `QR-${selectedStudent?.fullName?.replace(/\s+/g, '-')}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  const handlePrintQR = () => {
    if (!selectedStudent) return;
    const win = window.open('', '_blank', 'width=600,height=700');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>QR - ${selectedStudent.fullName}</title>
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
            <p class="name">${selectedStudent.fullName}</p>
            <p class="info">DNI: ${selectedStudent.dni}</p>
            <p class="info">${selectedStudent.level} · ${selectedStudent.grade}° Grado · Sección ${selectedStudent.section}</p>
            <p class="info">Turno: ${selectedStudent.shift}</p>
            <p class="info">Tutor: ${selectedStudent.tutorName}</p>
            <span class="badge">${selectedStudent.status}</span>
            <p class="footer">Pegar en la agenda escolar del alumno</p>
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 400);
  };

  const handleOpenEdit = (student: Student) => {
    setEditForm({ ...student });
    setEditErrors({});
    setSelectedStudent(student);
    setShowEditModal(true);
  };

  const validateEdit = () => {
    const e: Partial<Record<keyof Student, string>> = {};
    if (!editForm.fullName?.trim()) e.fullName = 'Requerido';
    if (!editForm.dni?.trim() || !/^\d{8}$/.test(editForm.dni)) e.dni = 'DNI debe tener 8 dígitos';
    if (!editForm.tutorName?.trim()) e.tutorName = 'Requerido';
    if (!editForm.tutorTelegram?.trim()) e.tutorTelegram = 'Requerido';
    setEditErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEdit() || !selectedStudent) return;
    setEditSaving(true);
    await new Promise(r => setTimeout(r, 300));
    onUpdate(selectedStudent.id, editForm);
    setEditSaving(false);
    setShowEditModal(false);
  };

  const setField = (field: keyof Student) => (
    ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setEditForm(p => ({ ...p, [field]: ev.target.value }));
    setEditErrors(p => ({ ...p, [field]: undefined }));
  };

  const handleOpenDelete = (student: Student) => {
    setStudentToDelete(student);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (studentToDelete) {
      onDelete(studentToDelete.id);
    }
    setShowDeleteConfirm(false);
    setStudentToDelete(null);
  };

  return (
    <>
      {/* Vista de tabla en desktop */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Alumno</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">DNI</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Nivel</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Grado/Sección</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Turno</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Tutor</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Telegram ID</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Estado</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {students.map((student) => (
              <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-teal-600">
                        {student.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-900">{student.fullName}</p>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{student.dni}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{student.level}</td>
                <td className="px-6 py-4 text-sm text-gray-700">{student.grade}° {student.section}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                    student.shift === 'Mañana' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'
                  }`}>
                    {student.shift}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">{student.tutorName}</td>
                <td className="px-6 py-4 text-sm text-gray-700">
                  <div className="flex items-center gap-1.5">
                    <i className="ri-telegram-line text-teal-500 text-base"></i>
                    <span>{student.tutorTelegram}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                    student.status === 'Activo' ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {student.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleShowIDCard(student)}
                      className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Generar Carnet"
                    >
                      <i className="ri-id-card-line text-lg"></i>
                    </button>
                    <button
                      onClick={() => handleShowQR(student)}
                      className="w-8 h-8 flex items-center justify-center text-teal-600 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                      title="Ver QR"
                    >
                      <i className="ri-qr-code-line text-lg"></i>
                    </button>
                    <button
                      onClick={() => handleOpenEdit(student)}
                      className="w-8 h-8 flex items-center justify-center text-amber-500 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                      title="Editar"
                    >
                      <i className="ri-edit-line text-lg"></i>
                    </button>
                    <button
                      onClick={() => handleOpenDelete(student)}
                      className="w-8 h-8 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Eliminar"
                    >
                      <i className="ri-delete-bin-line text-lg"></i>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Vista de tarjetas en móvil */}
      <div className="lg:hidden divide-y divide-gray-200">
        {students.map((student) => (
          <div key={student.id} className="p-4 hover:bg-gray-50 transition-colors">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-semibold text-teal-600">
                  {student.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-gray-900 mb-1">{student.fullName}</h4>
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                  <span className="flex items-center gap-1"><i className="ri-bank-card-line"></i>{student.dni}</span>
                  <span>•</span>
                  <span>{student.level}</span>
                  <span>•</span>
                  <span>{student.grade}° {student.section}</span>
                  <span>•</span>
                  <span className={`px-2 py-0.5 rounded-full font-medium ${
                    student.shift === 'Mañana' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'
                  }`}>
                    {student.shift}
                  </span>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap flex-shrink-0 ${
                student.status === 'Activo' ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-700'
              }`}>
                {student.status}
              </span>
            </div>
            <div className="space-y-2 mb-3 text-xs">
              <div className="flex items-center gap-2 text-gray-600">
                <i className="ri-parent-line w-4"></i>
                <span className="font-medium">Tutor:</span>
                <span>{student.tutorName}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <i className="ri-telegram-line w-4 text-teal-500"></i>
                <span className="font-medium">Telegram ID:</span>
                <span>{student.tutorTelegram}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleShowIDCard(student)}
                className="flex-1 px-3 py-2 bg-slate-50 text-slate-700 rounded-lg hover:bg-slate-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <i className="ri-id-card-line text-base"></i>
                <span className="text-xs font-medium">Carnet</span>
              </button>
              <button
                onClick={() => handleShowQR(student)}
                className="flex-1 px-3 py-2 bg-teal-50 text-teal-700 rounded-lg hover:bg-teal-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <i className="ri-qr-code-line text-base"></i>
                <span className="text-xs font-medium">QR</span>
              </button>
              <button
                onClick={() => handleOpenEdit(student)}
                className="px-3 py-2 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-colors flex items-center justify-center cursor-pointer"
                title="Editar"
              >
                <i className="ri-edit-line text-base"></i>
              </button>
              <button
                onClick={() => handleOpenDelete(student)}
                className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors flex items-center justify-center cursor-pointer"
                title="Eliminar"
              >
                <i className="ri-delete-bin-line text-base"></i>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ── MODAL QR ── */}
      {showQRModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
                  <i className="ri-qr-code-line text-white text-lg"></i>
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Código QR del Alumno</h3>
                  <p className="text-xs text-teal-100">Listo para imprimir</p>
                </div>
              </div>
              <button onClick={() => setShowQRModal(false)} className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors cursor-pointer">
                <i className="ri-close-line text-lg"></i>
              </button>
            </div>
            <div className="p-6">
              <div className="border-2 border-teal-400 rounded-2xl p-5 text-center bg-white shadow-sm mb-5 mx-auto w-fit">
                <p className="text-xs text-gray-400 uppercase tracking-widest mb-0.5">Sistema de Asistencia</p>
                <p className="text-xs font-bold text-teal-600 mb-3">Código QR de Identificación</p>
                <img src={qrDataUrl} alt="QR Code" className="w-44 h-44 mx-auto mb-3" />
                <p className="text-sm font-bold text-gray-900 leading-tight">{selectedStudent.fullName}</p>
                <p className="text-xs text-gray-500 mt-1">DNI: {selectedStudent.dni}</p>
                <p className="text-xs text-gray-500">{selectedStudent.level} · {selectedStudent.grade}° · Sección {selectedStudent.section}</p>
                <p className="text-xs text-gray-500">Turno: {selectedStudent.shift}</p>
                <div className="mt-3 bg-teal-50 border border-teal-200 rounded-full px-3 py-1 inline-block">
                  <span className="text-xs font-semibold text-teal-700">{selectedStudent.status}</span>
                </div>
                <p className="text-xs text-gray-400 mt-3">Pegar en la agenda escolar</p>
              </div>
              <div className="flex gap-3">
                <button onClick={handlePrintQR} className="flex-1 px-4 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer">
                  <i className="ri-printer-line text-lg"></i>
                  <span className="text-sm font-semibold">Imprimir</span>
                </button>
                <button onClick={handleDownloadQR} className="flex-1 px-4 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer">
                  <i className="ri-download-2-line text-lg"></i>
                  <span className="text-sm font-medium">Descargar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL EDITAR ── */}
      {showEditModal && selectedStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
                  <i className="ri-edit-line text-white text-lg"></i>
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Editar Alumno</h3>
                  <p className="text-xs text-amber-100">Modifica los datos del estudiante</p>
                </div>
              </div>
              <button onClick={() => setShowEditModal(false)} className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors cursor-pointer">
                <i className="ri-close-line text-lg"></i>
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Nombre completo */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    value={editForm.fullName || ''}
                    onChange={setField('fullName')}
                    className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent ${editErrors.fullName ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                  />
                  {editErrors.fullName && <p className="text-xs text-red-500 mt-1">{editErrors.fullName}</p>}
                </div>

                {/* DNI */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">DNI *</label>
                  <input
                    type="text"
                    value={editForm.dni || ''}
                    onChange={setField('dni')}
                    maxLength={8}
                    className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent ${editErrors.dni ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                  />
                  {editErrors.dni && <p className="text-xs text-red-500 mt-1">{editErrors.dni}</p>}
                </div>

                {/* Estado */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Estado</label>
                  <select value={editForm.status || 'Activo'} onChange={setField('status')} className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 cursor-pointer">
                    <option value="Activo">Activo</option>
                    <option value="Inactivo">Inactivo</option>
                  </select>
                </div>

                {/* Nivel */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Nivel *</label>
                  <select value={editForm.level || 'Primaria'} onChange={setField('level')} className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 cursor-pointer">
                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>

                {/* Grado */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Grado *</label>
                  <select value={editForm.grade || '1'} onChange={setField('grade')} className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 cursor-pointer">
                    {GRADES.map(g => <option key={g} value={g}>{g}°</option>)}
                  </select>
                </div>

                {/* Sección */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Sección *</label>
                  <select value={editForm.section || 'A'} onChange={setField('section')} className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 cursor-pointer">
                    {SECTIONS.map(s => <option key={s} value={s}>Sección {s}</option>)}
                  </select>
                </div>

                {/* Turno */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Turno *</label>
                  <select value={editForm.shift || 'Mañana'} onChange={setField('shift')} className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-400 cursor-pointer">
                    {SHIFTS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                {/* Tutor */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Nombre del Padre / Tutor *</label>
                  <input
                    type="text"
                    value={editForm.tutorName || ''}
                    onChange={setField('tutorName')}
                    className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent ${editErrors.tutorName ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                  />
                  {editErrors.tutorName && <p className="text-xs text-red-500 mt-1">{editErrors.tutorName}</p>}
                </div>

                {/* Telegram del tutor */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Telegram del Tutor (Chat ID) *</label>
                  <div className="relative">
                    <div className="w-10 h-10 flex items-center justify-center absolute left-0 top-0 bottom-0">
                      <i className="ri-telegram-line text-teal-500 text-lg"></i>
                    </div>
                    <input
                      type="text"
                      value={editForm.tutorTelegram || ''}
                      onChange={setField('tutorTelegram')}
                      placeholder="123456789 (ID numérico de Telegram)"
                      className={`w-full pl-10 pr-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-amber-400 focus:border-transparent ${editErrors.tutorTelegram ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
                    />
                  </div>
                  {editErrors.tutorTelegram && <p className="text-xs text-red-500 mt-1">{editErrors.tutorTelegram}</p>}
                  <p className="text-xs text-gray-500 mt-1.5 flex items-start gap-1">
                    <i className="ri-information-line text-gray-400 flex-shrink-0 mt-0.5"></i>
                    <span>El Chat ID es un número único de Telegram. El tutor puede obtenerlo enviando <strong>/start</strong> a tu bot o usando <strong>@userinfobot</strong></span>
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowEditModal(false)} className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" disabled={editSaving} className="flex-1 py-2.5 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors text-sm font-semibold whitespace-nowrap cursor-pointer disabled:bg-gray-300 flex items-center justify-center gap-2">
                  {editSaving ? (
                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Guardando...</>
                  ) : (
                    <><i className="ri-save-line"></i>Guardar Cambios</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL CONFIRMAR ELIMINAR ── */}
      {showDeleteConfirm && studentToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-delete-bin-2-line text-red-500 text-3xl"></i>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">¿Eliminar alumno?</h3>
              <p className="text-sm text-gray-600 mb-1">Estás a punto de eliminar a:</p>
              <p className="text-sm font-semibold text-gray-900 mb-1">{studentToDelete.fullName}</p>
              <p className="text-xs text-gray-500 mb-6">DNI: {studentToDelete.dni} · {studentToDelete.grade}° {studentToDelete.section}</p>
              <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-5">Esta acción no se puede deshacer.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => { setShowDeleteConfirm(false); setStudentToDelete(null); }}
                  className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showIDCard && selectedStudent && (
        <StudentIDCard student={selectedStudent} onClose={() => setShowIDCard(false)} />
      )}
    </>
  );
}