import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void;
}

export default function QRScanner({ onScanSuccess }: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualCode, setManualCode] = useState('');

  // Usar ref en lugar de state para evitar que el closure capture un valor viejo
  const lastScanTimeRef = useRef<number>(0);
  const lastScannedCodeRef = useRef<string>('');

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const scannerDivId = 'qr-reader-main';

  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          const list = devices.map((d) => ({
            id: d.id,
            label: d.label || `Cámara ${d.id}`,
          }));
          setCameras(list);
          setSelectedCamera(list[list.length - 1].id);
        } else {
          setError('No se encontraron cámaras disponibles.');
        }
      })
      .catch(() => setError('No se pudo acceder a las cámaras del dispositivo.'));
  }, []);

  const startScanning = async () => {
    if (!selectedCamera) return;
    try {
      setError('');
      const qr = new Html5Qrcode(scannerDivId);
      html5QrCodeRef.current = qr;

      await qr.start(
        selectedCamera,
        { fps: 10, qrbox: { width: 260, height: 260 } },
        (decodedText) => {
          const now = Date.now();
          // Bloquear si es el mismo código en menos de 5 segundos
          if (
            decodedText === lastScannedCodeRef.current &&
            now - lastScanTimeRef.current < 5000
          ) {
            return;
          }
          lastScanTimeRef.current = now;
          lastScannedCodeRef.current = decodedText;
          onScanSuccess(decodedText);
        },
        () => { /* errores de frame normales, ignorar */ }
      );
      setIsScanning(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Permission') || msg.includes('permission')) {
        setError('Permiso de cámara denegado. Permite el acceso en tu navegador.');
      } else if (msg.includes('NotFound')) {
        setError('No se encontró ninguna cámara.');
      } else {
        setError('No se pudo iniciar la cámara. Usa el ingreso manual.');
      }
    }
  };

  const stopScanning = async () => {
    if (html5QrCodeRef.current && isScanning) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch { /* ignorar */ }
      setIsScanning(false);
    }
  };

  const switchCamera = async () => {
    if (cameras.length <= 1) return;
    const idx = cameras.findIndex((c) => c.id === selectedCamera);
    const next = cameras[(idx + 1) % cameras.length];
    await stopScanning();
    setSelectedCamera(next.id);
    setTimeout(startScanning, 400);
  };

  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current && isScanning) {
        html5QrCodeRef.current.stop().catch(() => {});
      }
    };
  }, [isScanning]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      onScanSuccess(manualCode.trim());
      setManualCode('');
      setShowManualInput(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
            <i className="ri-qr-scan-2-line text-white text-xl"></i>
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Escáner QR</h3>
            <p className="text-xs text-teal-100">
              {isScanning ? 'Cámara activa — apunta al QR del alumno' : 'Activa la cámara para comenzar'}
            </p>
          </div>
        </div>
        {isScanning && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-xs text-white font-medium">EN VIVO</span>
          </div>
        )}
      </div>

      <div className="p-5">
        {/* Error */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <i className="ri-error-warning-line text-red-500 text-lg flex-shrink-0 mt-0.5"></i>
            <p className="text-sm text-red-700 flex-1">{error}</p>
            <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 cursor-pointer">
              <i className="ri-close-line"></i>
            </button>
          </div>
        )}

        {/* Selector de cámara */}
        {cameras.length > 1 && !isScanning && (
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-600 mb-1">Cámara</label>
            <select
              value={selectedCamera}
              onChange={(e) => setSelectedCamera(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 cursor-pointer"
            >
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* Área del escáner */}
        <div className="relative rounded-xl overflow-hidden bg-gray-900" style={{ minHeight: '300px' }}>
          <div id={scannerDivId} className="w-full" />
          {!isScanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900">
              <div className="w-20 h-20 border-4 border-dashed border-gray-600 rounded-xl flex items-center justify-center mb-3">
                <i className="ri-qr-code-line text-gray-500 text-3xl"></i>
              </div>
              <p className="text-gray-400 text-sm">Cámara inactiva</p>
            </div>
          )}
          {/* Marco de escaneo animado */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-52 h-52 relative">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-teal-400 rounded-tl-lg"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-teal-400 rounded-tr-lg"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-teal-400 rounded-bl-lg"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-teal-400 rounded-br-lg"></div>
              </div>
            </div>
          )}
        </div>

        {/* Controles */}
        <div className="mt-4 flex flex-wrap gap-2">
          {!isScanning ? (
            <button
              onClick={startScanning}
              disabled={!selectedCamera}
              className="flex-1 py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer text-sm font-semibold"
            >
              <i className="ri-camera-line mr-2"></i>
              Activar Cámara
            </button>
          ) : (
            <button
              onClick={stopScanning}
              className="flex-1 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors whitespace-nowrap cursor-pointer text-sm font-semibold"
            >
              <i className="ri-stop-circle-line mr-2"></i>
              Detener
            </button>
          )}

          {cameras.length > 1 && (
            <button
              onClick={switchCamera}
              className="px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap cursor-pointer text-sm font-medium"
              title="Cambiar cámara"
            >
              <i className="ri-camera-switch-line text-lg"></i>
            </button>
          )}

          <button
            onClick={() => setShowManualInput(!showManualInput)}
            className="px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap cursor-pointer text-sm font-medium"
            title="Ingresar código manualmente"
          >
            <i className="ri-keyboard-line text-lg"></i>
          </button>
        </div>

        {/* Ingreso manual */}
        {showManualInput && (
          <form onSubmit={handleManualSubmit} className="mt-3 flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Ingresa el código QR del alumno"
              className="flex-1 px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
              autoFocus
            />
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="px-4 py-2.5 bg-teal-500 text-white rounded-lg hover:bg-teal-600 disabled:bg-gray-300 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer text-sm font-medium"
            >
              OK
            </button>
          </form>
        )}

        {/* Instrucciones */}
        <div className="mt-4 p-3 bg-teal-50 border border-teal-100 rounded-lg">
          <p className="text-xs font-semibold text-teal-700 mb-1.5">
            <i className="ri-information-line mr-1"></i>Cómo usar:
          </p>
          <ul className="text-xs text-teal-600 space-y-1">
            <li>• Activa la cámara y apunta al QR del alumno</li>
            <li>• El registro se hace <strong>automáticamente</strong> al detectar el código</li>
            <li>• El estado (Presente/Tardanza/Falta) se calcula según la hora actual</li>
            <li>• Se notifica al padre por WhatsApp automáticamente</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
