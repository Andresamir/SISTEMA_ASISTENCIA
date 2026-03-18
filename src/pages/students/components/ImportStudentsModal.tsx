import { useState, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import type { Student } from '../../../types';

interface ImportStudentsModalProps {
  onClose: () => void;
  onImport: (students: Student[]) => void;
  existingStudents: Student[];
}

type ParsedRow = {
  fullName: string;
  dni: string;
  level: string;
  grade: string;
  section: string;
  shift: string;
  tutorName: string;
  tutorTelegram: string;
  status: string;
};

type RowStatus = 'ok' | 'duplicate' | 'error';

interface PreviewRow {
  index: number;
  data: ParsedRow;
  status: RowStatus;
  errors: string[];
}

const REQUIRED_HEADERS = [
  'Nombre Completo',
  'DNI',
  'Nivel',
  'Grado',
  'Sección',
  'Turno',
  'Nombre Tutor',
  'Telegram Tutor',
  'Estado',
];

function validateRow(
  row: ParsedRow,
  existingDNIs: Set<string>,
  rowDNIs: Set<string>
): { status: RowStatus; errors: string[] } {
  const errors: string[] = [];

  if (!row.fullName) errors.push('Nombre requerido');
  if (!row.dni || !/^\d{8}$/.test(row.dni)) errors.push('DNI inválido (8 dígitos)');
  if (!['Primaria', 'Secundaria'].includes(row.level))
    errors.push('Nivel debe ser Primaria o Secundaria');
  if (!['1', '2', '3', '4', '5', '6'].includes(String(row.grade)))
    errors.push('Grado debe ser 1-6');
  if (!['A', 'B', 'C', 'D'].includes((row.section || '').toUpperCase()))
    errors.push('Sección debe ser A, B, C o D');
  if (!['Mañana', 'Tarde'].includes(row.shift))
    errors.push('Turno debe ser Mañana o Tarde');
  if (!row.tutorName) errors.push('Nombre del tutor requerido');
  if (!row.tutorTelegram) errors.push('Telegram del tutor requerido');

  if (errors.length > 0) return { status: 'error', errors };

  if (existingDNIs.has(row.dni) || rowDNIs.has(row.dni)) {
    return { status: 'duplicate', errors: ['DNI ya existe en el sistema'] };
  }

  return { status: 'ok', errors: [] };
}

export default function ImportStudentsModal({
  onClose,
  onImport,
  existingStudents,
}: ImportStudentsModalProps) {
  const [step, setStep] = useState<'upload' | 'preview' | 'importing' | 'done'>('upload');
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState('');
  const [parseError, setParseError] = useState('');
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [importedCount, setImportedCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const existingDNIs = new Set(existingStudents.map((s) => s.dni));

  const processFile = useCallback(
    (file: File) => {
      setParseError('');
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!['xlsx', 'xls', 'csv'].includes(ext || '')) {
        setParseError('Solo se aceptan archivos .xlsx, .xls o .csv');
        return;
      }
      setFileName(file.name);

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonRows: Record<string, string>[] = XLSX.utils.sheet_to_json(worksheet, {
            defval: '',
          });

          if (jsonRows.length === 0) {
            setParseError('El archivo está vacío o no tiene datos.');
            return;
          }

          const headers = Object.keys(jsonRows[0]);
          const missingHeaders = REQUIRED_HEADERS.filter((rh) => !headers.includes(rh));
          if (missingHeaders.length > 0) {
            setParseError(
              `Columnas faltantes: ${missingHeaders.join(', ')}. Descarga la plantilla para ver el formato correcto.`
            );
            return;
          }

          const seenDNIs = new Set<string>();
          const preview: PreviewRow[] = [];

          jsonRows.forEach((row, i) => {
            const parsed: ParsedRow = {
              fullName: String(row['Nombre Completo'] || '').trim(),
              dni: String(row['DNI'] || '').trim(),
              level: String(row['Nivel'] || '').trim(),
              grade: String(row['Grado'] || '').trim(),
              section: String(row['Sección'] || '').trim().toUpperCase(),
              shift: String(row['Turno'] || '').trim(),
              tutorName: String(row['Nombre Tutor'] || '').trim(),
              tutorTelegram: String(row['Telegram Tutor'] || '').trim(),
              status: String(row['Estado'] || 'Activo').trim(),
            };
            const { status, errors } = validateRow(parsed, existingDNIs, seenDNIs);
            if (status === 'ok') seenDNIs.add(parsed.dni);
            preview.push({ index: i + 2, data: parsed, status, errors });
          });

          setPreviewRows(preview);
          setStep('preview');
        } catch {
          setParseError('No se pudo leer el archivo. Asegúrate de que sea un Excel o CSV válido.');
        }
      };
      reader.readAsArrayBuffer(file);
    },
    [existingDNIs]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const downloadTemplate = () => {
    const data = [
      {
        'Nombre Completo': 'Juan Carlos Pérez García',
        'DNI': '12345678',
        'Nivel': 'Primaria',
        'Grado': '1',
        'Sección': 'A',
        'Turno': 'Mañana',
        'Nombre Tutor': 'María García',
        'Telegram Tutor': '123456789',
        'Estado': 'Activo',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(data);
    worksheet['!cols'] = [
      { wch: 30 }, { wch: 12 }, { wch: 12 }, { wch: 8 },
      { wch: 10 }, { wch: 12 }, { wch: 25 }, { wch: 18 }, { wch: 10 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Alumnos');

    // Generar el archivo como ArrayBuffer y forzar descarga como .xlsx
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_alumnos.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    setStep('importing');
    const validRows = previewRows.filter((r) => r.status === 'ok');
    const newStudents: Student[] = validRows.map((row) => {
      const id = `student-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const qrPayload = JSON.stringify({ id, dni: row.data.dni, name: row.data.fullName });
      return {
        id,
        fullName: row.data.fullName,
        dni: row.data.dni,
        level: row.data.level as 'Primaria' | 'Secundaria',
        grade: row.data.grade,
        section: row.data.section,
        shift: row.data.shift as 'Mañana' | 'Tarde',
        tutorName: row.data.tutorName,
        tutorTelegram: row.data.tutorTelegram,
        qrCode: qrPayload,
        status: row.data.status === 'Inactivo' ? 'Inactivo' : 'Activo',
        createdAt: new Date().toISOString().split('T')[0],
      };
    });

    setImportedCount(newStudents.length);
    setStep('done');
    onImport(newStudents);
  };

  const okCount = previewRows.filter((r) => r.status === 'ok').length;
  const dupCount = previewRows.filter((r) => r.status === 'duplicate').length;
  const errCount = previewRows.filter((r) => r.status === 'error').length;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
              <i className="ri-upload-2-line text-white text-lg"></i>
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Importar Lista de Alumnos</h3>
              <p className="text-xs text-teal-100">Carga masiva desde archivo Excel o CSV</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors cursor-pointer"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        {/* Pasos */}
        <div className="flex items-center gap-0 px-6 pt-4 pb-2 flex-shrink-0">
          {['Subir archivo', 'Revisar datos', 'Importar'].map((label, i) => {
            const stepKeys = ['upload', 'preview', 'importing'];
            const active = stepKeys.indexOf(step) >= i || step === 'done';
            return (
              <div key={label} className="flex items-center gap-2">
                {i > 0 && <div className="w-10 h-px bg-gray-200 mx-1"></div>}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    active ? 'bg-teal-500 text-white' : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {active && stepKeys.indexOf(step) > i ? (
                    <i className="ri-check-line text-xs"></i>
                  ) : (
                    i + 1
                  )}
                </div>
                <span className={`text-xs font-medium ${active ? 'text-gray-700' : 'text-gray-400'}`}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="overflow-y-auto flex-1 p-6">
          {/* PASO 1: Subir */}
          {step === 'upload' && (
            <div className="space-y-5">
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                  dragOver
                    ? 'border-teal-400 bg-teal-50'
                    : 'border-gray-300 hover:border-teal-400 hover:bg-teal-50/50'
                }`}
              >
                <div className="w-14 h-14 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-file-excel-2-line text-teal-600 text-2xl"></i>
                </div>
                <p className="text-sm font-semibold text-gray-700 mb-1">Arrastra tu archivo aquí</p>
                <p className="text-xs text-gray-500 mb-3">o haz clic para seleccionar</p>
                <span className="inline-block bg-teal-500 text-white text-xs font-medium px-4 py-2 rounded-lg">
                  Seleccionar archivo Excel
                </span>
                <p className="text-xs text-gray-400 mt-3">Formatos aceptados: .xlsx, .xls, .csv</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {parseError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                  <i className="ri-error-warning-line text-red-500 text-lg flex-shrink-0 mt-0.5"></i>
                  <p className="text-sm text-red-700">{parseError}</p>
                </div>
              )}

              {/* Plantilla */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <i className="ri-information-line text-amber-600 text-base"></i>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-amber-800 mb-1">¿Primera vez importando?</p>
                    <p className="text-xs text-amber-700 mb-3">
                      Descarga la plantilla Excel, llénala con los datos de tus alumnos y luego súbela aquí.
                      El archivo debe tener exactamente estas columnas:
                    </p>
                    <div className="flex flex-wrap gap-1 mb-3">
                      {REQUIRED_HEADERS.map((h) => (
                        <span key={h} className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded font-mono">
                          {h}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={downloadTemplate}
                      className="flex items-center gap-2 bg-amber-500 text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-amber-600 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <i className="ri-download-2-line"></i>
                      Descargar Plantilla Excel (.xlsx)
                    </button>
                  </div>
                </div>
              </div>

              {/* Instrucciones */}
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wide">
                  Valores válidos por columna
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                  <div><span className="font-medium">Nivel:</span> Primaria / Secundaria</div>
                  <div><span className="font-medium">Grado:</span> 1, 2, 3, 4, 5 o 6</div>
                  <div><span className="font-medium">Sección:</span> A, B, C o D</div>
                  <div><span className="font-medium">Turno:</span> Mañana / Tarde</div>
                  <div><span className="font-medium">Estado:</span> Activo / Inactivo</div>
                  <div><span className="font-medium">DNI:</span> 8 dígitos exactos</div>
                  <div><span className="font-medium">Telegram:</span> Chat ID numérico</div>
                </div>
              </div>
            </div>
          )}

          {/* PASO 2: Vista previa */}
          {step === 'preview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-green-600">{okCount}</p>
                  <p className="text-xs text-green-700 font-medium mt-0.5">Listos para importar</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-amber-600">{dupCount}</p>
                  <p className="text-xs text-amber-700 font-medium mt-0.5">Duplicados (se omitirán)</p>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-red-600">{errCount}</p>
                  <p className="text-xs text-red-700 font-medium mt-0.5">Con errores (se omitirán)</p>
                </div>
              </div>

              {okCount === 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                  <i className="ri-error-warning-line text-red-500 text-lg"></i>
                  <p className="text-sm text-red-700 font-medium">
                    No hay registros válidos para importar. Revisa los errores y corrige el archivo.
                  </p>
                </div>
              )}

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="bg-gray-50 px-4 py-2.5 border-b border-gray-200">
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Vista previa — {previewRows.length} filas encontradas · {fileName}
                  </p>
                </div>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">#</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">Nombre</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">DNI</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">Nivel</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">Grado/Sec.</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">Turno</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {previewRows.map((row) => (
                        <tr
                          key={row.index}
                          className={
                            row.status === 'ok'
                              ? 'bg-white'
                              : row.status === 'duplicate'
                              ? 'bg-amber-50'
                              : 'bg-red-50'
                          }
                        >
                          <td className="px-3 py-2 text-gray-400">{row.index}</td>
                          <td className="px-3 py-2 font-medium text-gray-800">{row.data.fullName || '—'}</td>
                          <td className="px-3 py-2 text-gray-600">{row.data.dni || '—'}</td>
                          <td className="px-3 py-2 text-gray-600">{row.data.level || '—'}</td>
                          <td className="px-3 py-2 text-gray-600">
                            {row.data.grade}° {row.data.section}
                          </td>
                          <td className="px-3 py-2 text-gray-600">{row.data.shift || '—'}</td>
                          <td className="px-3 py-2">
                            {row.status === 'ok' && (
                              <span className="inline-flex items-center gap-1 text-green-700 font-medium">
                                <i className="ri-checkbox-circle-fill"></i> OK
                              </span>
                            )}
                            {row.status === 'duplicate' && (
                              <span
                                className="inline-flex items-center gap-1 text-amber-700 font-medium"
                                title={row.errors.join(', ')}
                              >
                                <i className="ri-error-warning-line"></i> Duplicado
                              </span>
                            )}
                            {row.status === 'error' && (
                              <span
                                className="inline-flex items-center gap-1 text-red-700 font-medium"
                                title={row.errors.join(', ')}
                              >
                                <i className="ri-close-circle-line"></i> {row.errors[0]}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PASO 3: Importando */}
          {step === 'importing' && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm font-semibold text-gray-700">Importando alumnos...</p>
              <p className="text-xs text-gray-500">Por favor espera un momento</p>
            </div>
          )}

          {/* PASO 4: Listo */}
          {step === 'done' && (
            <div className="flex flex-col items-center justify-center py-10 gap-5">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                <i className="ri-checkbox-circle-fill text-green-500 text-4xl"></i>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900 mb-1">¡Importación completada!</p>
                <p className="text-sm text-gray-600">
                  Se importaron{' '}
                  <strong className="text-teal-600">{importedCount} alumnos</strong> correctamente.
                </p>
              </div>
              <button
                onClick={onClose}
                className="px-8 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                Ver lista de alumnos
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        {(step === 'upload' || step === 'preview') && (
          <div className="flex gap-3 px-6 py-4 border-t border-gray-200 flex-shrink-0">
            <button
              onClick={
                step === 'preview'
                  ? () => { setStep('upload'); setPreviewRows([]); setFileName(''); }
                  : onClose
              }
              className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              {step === 'preview' ? 'Volver' : 'Cancelar'}
            </button>
            {step === 'preview' && (
              <button
                onClick={handleImport}
                disabled={okCount === 0}
                className="flex-1 py-2.5 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors text-sm font-semibold whitespace-nowrap cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <i className="ri-upload-2-line"></i>
                Importar {okCount} alumno{okCount !== 1 ? 's' : ''}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}