import { useState } from 'react';
import type { Student } from '../../../types';
import QRCode from 'qrcode';

interface StudentIDCardProps {
  student: Student;
  onClose: () => void;
}

export default function StudentIDCard({ student, onClose }: StudentIDCardProps) {
  const [generating, setGenerating] = useState(false);

  const generatePDF = async () => {
    setGenerating(true);

    try {
      const qrData = JSON.stringify({ id: student.id, dni: student.dni, name: student.fullName });
      const qrDataUrl = await QRCode.toDataURL(qrData, {
        width: 600,
        margin: 1,
        color: { dark: '#071544', light: '#ffffff' },
      });

      const initials = student.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

      const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Carnet - ${student.fullName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', Arial, sans-serif;
      background: #f1f5f9;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 32px;
    }
    .page-title { font-size: 13px; color: #64748b; margin-bottom: 20px; text-align: center; letter-spacing: 0.5px; }
    .card-front { width: 340px; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,0.12); margin-bottom: 20px; }
    .card-header { background: linear-gradient(135deg, #071544 0%, #0A1F5C 50%, #1A3580 100%); padding: 18px 20px 14px; position: relative; overflow: hidden; }
    .card-header::before { content: ''; position: absolute; top: -30px; right: -30px; width: 120px; height: 120px; background: rgba(212,160,23,0.12); border-radius: 50%; }
    .card-header::after { content: ''; position: absolute; bottom: -20px; left: -20px; width: 80px; height: 80px; background: rgba(240,192,64,0.08); border-radius: 50%; }
    .logo-container { position: relative; z-index: 2; display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .logo { width: 36px; height: 36px; background: #ffffff; border-radius: 8px; padding: 4px; }
    .school-info { flex: 1; }
    .school-label { font-size: 8px; color: rgba(255,255,255,0.65); text-transform: uppercase; letter-spacing: 1.2px; margin-bottom: 2px; }
    .school-name { font-size: 13px; font-weight: 800; color: #ffffff; line-height: 1.2; }
    .card-type { display: inline-block; margin-top: 8px; background: linear-gradient(90deg, #D4A017, #F0C040); color: #071544; font-size: 9px; font-weight: 700; padding: 3px 10px; border-radius: 999px; letter-spacing: 0.8px; text-transform: uppercase; position: relative; z-index: 2; }
    .card-body { padding: 20px; display: flex; gap: 16px; align-items: flex-start; }
    .avatar { width: 64px; height: 64px; background: linear-gradient(135deg, #FFF8E7, #FFE9B8); border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 800; color: #071544; flex-shrink: 0; border: 2px solid #F0C040; }
    .student-info { flex: 1; }
    .student-name { font-size: 15px; font-weight: 800; color: #0f172a; line-height: 1.3; margin-bottom: 6px; }
    .info-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
    .info-label { font-size: 9px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; width: 36px; flex-shrink: 0; }
    .info-value { font-size: 11px; font-weight: 600; color: #334155; }
    .status-badge { display: inline-flex; align-items: center; gap: 4px; margin-top: 8px; background: #FFF8E7; border: 1px solid #F0C040; color: #071544; font-size: 10px; font-weight: 700; padding: 3px 10px; border-radius: 999px; }
    .status-dot { width: 6px; height: 6px; background: #D4A017; border-radius: 50%; }
    .card-divider { height: 1px; background: #f1f5f9; margin: 0 20px; }
    .card-footer { padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .qr-container { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .qr-img { width: 160px; height: 160px; border-radius: 12px; border: 3px solid #071544; padding: 8px; background: #fff; }
    .qr-label { font-size: 11px; color: #071544; text-align: center; letter-spacing: 0.5px; font-weight: 700; }
    .footer-info { display: flex; gap: 24px; justify-content: center; width: 100%; }
    .footer-item { text-align: center; }
    .footer-label { font-size: 9px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 2px; }
    .footer-value { font-size: 11px; font-weight: 700; color: #334155; }
    .card-bottom-strip { background: linear-gradient(90deg, #D4A017, #F0C040, #D4A017); height: 5px; }
    .card-back { width: 340px; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,0.12); }
    .back-header { background: linear-gradient(135deg, #071544 0%, #0A1F5C 100%); padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; }
    .back-logo { width: 32px; height: 32px; background: #ffffff; border-radius: 6px; padding: 3px; }
    .back-header-text { font-size: 11px; font-weight: 700; color: #ffffff; letter-spacing: 0.5px; }
    .back-header-sub { font-size: 9px; color: #F0C040; margin-top: 1px; }
    .back-body { padding: 18px 20px; }
    .back-section-title { font-size: 9px; font-weight: 700; color: #071544; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
    .back-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #f8fafc; }
    .back-row:last-child { border-bottom: none; }
    .back-key { font-size: 10px; color: #64748b; font-weight: 500; }
    .back-val { font-size: 11px; color: #0f172a; font-weight: 700; text-align: right; }
    .back-bottom-strip { background: linear-gradient(90deg, #D4A017, #F0C040, #D4A017); height: 5px; }
    .actions { display: flex; gap: 12px; margin-top: 24px; }
    .btn { padding: 12px 28px; border-radius: 10px; font-size: 13px; font-weight: 700; cursor: pointer; border: none; display: flex; align-items: center; gap: 8px; transition: opacity 0.2s; }
    .btn:hover { opacity: 0.88; }
    .btn-primary { background: linear-gradient(135deg, #071544, #1A3580); color: #fff; }
    .btn-secondary { background: #fff; color: #334155; border: 1.5px solid #e2e8f0; }
    @media print {
      body { background: #fff; padding: 0; justify-content: flex-start; }
      .actions { display: none; }
      .page-title { display: none; }
      .card-front, .card-back { box-shadow: none; margin-bottom: 16px; }
    }
  </style>
</head>
<body>
  <p class="page-title">Carnet Estudiantil &mdash; ${student.fullName}</p>
  <div class="card-front">
    <div class="card-header">
      <div class="logo-container">
        <img src="https://static.readdy.ai/image/637245dcd209b8280a76b9094dfb4864/a0b0547b3966c0f1ae9e7dedf8aebe7b.png" alt="Logo Blas Pascal" class="logo" />
        <div class="school-info">
          <p class="school-label">Institución Educativa Privada</p>
          <p class="school-name">I.E.P. Blas Pascal</p>
        </div>
      </div>
      <span class="card-type">Carnet Estudiantil</span>
    </div>
    <div class="card-body">
      <div class="avatar">${initials}</div>
      <div class="student-info">
        <p class="student-name">${student.fullName}</p>
        <div class="info-row"><span class="info-label">DNI</span><span class="info-value">${student.dni}</span></div>
        <div class="info-row"><span class="info-label">Nivel</span><span class="info-value">${student.level}</span></div>
        <div class="info-row"><span class="info-label">Grado</span><span class="info-value">${student.grade}° Grado — Sección ${student.section}</span></div>
        <span class="status-badge"><span class="status-dot"></span>${student.status}</span>
      </div>
    </div>
    <div class="card-divider"></div>
    <div class="card-footer">
      <div class="qr-container">
        <img class="qr-img" src="${qrDataUrl}" alt="QR Code" />
        <p class="qr-label">Escanear para registrar asistencia</p>
      </div>
      <div class="footer-info">
        <div class="footer-item">
          <p class="footer-label">Año Escolar</p>
          <p class="footer-value">${new Date().getFullYear()}</p>
        </div>
        <div class="footer-item">
          <p class="footer-label">ID Alumno</p>
          <p class="footer-value" style="font-size:9px; letter-spacing:0.5px;">${student.id.slice(0, 12).toUpperCase()}</p>
        </div>
      </div>
    </div>
    <div class="card-bottom-strip"></div>
  </div>
  <div class="card-back">
    <div class="back-header">
      <div>
        <p class="back-header-text">Información Académica</p>
        <p class="back-header-sub">I.E.P. Blas Pascal</p>
      </div>
      <img src="https://static.readdy.ai/image/637245dcd209b8280a76b9094dfb4864/a0b0547b3966c0f1ae9e7dedf8aebe7b.png" alt="Logo" class="back-logo" />
    </div>
    <div class="back-body">
      <p class="back-section-title">Datos Académicos</p>
      <div class="back-row"><span class="back-key">Nombre completo</span><span class="back-val">${student.fullName}</span></div>
      <div class="back-row"><span class="back-key">DNI</span><span class="back-val">${student.dni}</span></div>
      <div class="back-row"><span class="back-key">Nivel educativo</span><span class="back-val">${student.level}</span></div>
      <div class="back-row"><span class="back-key">Grado</span><span class="back-val">${student.grade}° Grado</span></div>
      <div class="back-row"><span class="back-key">Sección</span><span class="back-val">Sección ${student.section}</span></div>
      <div class="back-row"><span class="back-key">Estado</span><span class="back-val">${student.status}</span></div>
      <div class="back-row"><span class="back-key">Año escolar</span><span class="back-val">${new Date().getFullYear()}</span></div>
      <div class="back-row"><span class="back-key">ID Alumno</span><span class="back-val" style="font-size:9px; letter-spacing:0.5px;">${student.id.slice(0, 12).toUpperCase()}</span></div>
    </div>
    <div class="back-bottom-strip"></div>
  </div>
  <div class="actions">
    <button class="btn btn-primary" onclick="window.print()">&#128424; Imprimir / Guardar PDF</button>
    <button class="btn btn-secondary" onclick="window.close()">&#10005; Cerrar</button>
  </div>
</body>
</html>`;

      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const win = window.open(blobUrl, '_blank');
      if (!win) {
        alert('Por favor permite las ventanas emergentes en tu navegador para generar el carnet.');
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      console.error('Error generando carnet:', err);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#071544] via-[#0A1F5C] to-[#1A3580] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center">
              <i className="ri-id-card-line text-white text-lg"></i>
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Carnet Estudiantil</h3>
              <p className="text-xs text-[#F0C040]">PDF con código QR</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        <div className="p-6">
          {/* Preview mini del carnet */}
          <div className="bg-gradient-to-br from-[#071544] via-[#0A1F5C] to-[#1A3580] rounded-xl p-4 mb-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#D4A017]/10 rounded-full -translate-y-8 translate-x-8"></div>
            <div className="absolute bottom-0 left-0 w-16 h-16 bg-[#F0C040]/10 rounded-full translate-y-6 -translate-x-6"></div>
            <div className="relative flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-[#FFF8E7] to-[#FFE9B8] rounded-xl flex items-center justify-center flex-shrink-0 border-2 border-[#F0C040]">
                <span className="text-[#071544] font-bold text-sm">
                  {student.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-sm truncate">{student.fullName}</p>
                <p className="text-[#F0C040] text-xs">DNI: {student.dni}</p>
                <p className="text-white/80 text-xs">{student.level} · {student.grade}° · Sección {student.section}</p>
              </div>
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                <i className="ri-qr-code-line text-[#071544] text-xl"></i>
              </div>
            </div>
          </div>

          {/* Info del carnet */}
          <div className="space-y-2 mb-5">
            {[
              'Datos completos del alumno',
              'Código QR grande optimizado para escaneo',
              'Frente y reverso listos para imprimir',
              'Diseño profesional con logo institucional',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-gray-600">
                <div className="w-5 h-5 flex items-center justify-center text-[#D4A017]">
                  <i className="ri-check-line"></i>
                </div>
                <span>{item}</span>
              </div>
            ))}
          </div>

          {/* Botón */}
          <button
            onClick={generatePDF}
            disabled={generating}
            className="w-full px-4 py-3 bg-gradient-to-r from-[#071544] to-[#1A3580] text-white rounded-xl hover:from-[#0A1F5C] hover:to-[#1A3580] transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <>
                <i className="ri-loader-4-line text-lg animate-spin"></i>
                <span className="text-sm font-semibold">Generando...</span>
              </>
            ) : (
              <>
                <i className="ri-file-pdf-line text-lg"></i>
                <span className="text-sm font-semibold">Generar e Imprimir Carnet PDF</span>
              </>
            )}
          </button>
          <p className="text-xs text-gray-400 text-center mt-2">
            Se abrirá una ventana para imprimir o guardar como PDF
          </p>
        </div>
      </div>
    </div>
  );
}