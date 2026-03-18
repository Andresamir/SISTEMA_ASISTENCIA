import { useState } from 'react';

export type ReportPeriod = 'month' | 'range' | 'year';

export interface ReportConfig {
  period: ReportPeriod;
  month: string;
  year: string;
  dateFrom: string;
  dateTo: string;
}

interface Props {
  config: ReportConfig;
  onChange: (config: ReportConfig) => void;
}

const MONTHS = [
  { value: '01', label: 'Enero' },
  { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' },
  { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => String(currentYear - i));

export default function ReportConfigPanel({ config, onChange }: Props) {
  const [localConfig, setLocalConfig] = useState<ReportConfig>(config);
  const today = new Date().toISOString().split('T')[0];

  const update = (partial: Partial<ReportConfig>) => {
    const updated = { ...localConfig, ...partial };
    setLocalConfig(updated);
    onChange(updated);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #D4A017, #F0C040)' }}>
          <i className="ri-calendar-2-line text-white text-lg"></i>
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900">Período del Reporte</h3>
          <p className="text-xs text-gray-500">Selecciona el rango de fechas a incluir</p>
        </div>
      </div>

      {/* Tipo de período */}
      <div className="flex gap-2 mb-4">
        {[
          { value: 'month', label: 'Por Mes', icon: 'ri-calendar-line' },
          { value: 'range', label: 'Rango', icon: 'ri-calendar-2-line' },
          { value: 'year', label: 'Año Completo', icon: 'ri-calendar-todo-line' },
        ].map((opt) => (
          <button
            key={opt.value}
            onClick={() => update({ period: opt.value as ReportPeriod })}
            className="flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border-2 transition-all cursor-pointer text-center"
            style={
              localConfig.period === opt.value
                ? { borderColor: '#071544', background: 'linear-gradient(135deg, #071544, #1A3580)', color: '#fff' }
                : { borderColor: '#e5e7eb', background: '#f9fafb', color: '#374151' }
            }
          >
            <i className={`${opt.icon} text-lg`}></i>
            <span className="text-xs font-semibold whitespace-nowrap">{opt.label}</span>
          </button>
        ))}
      </div>

      {/* Controles según período */}
      {localConfig.period === 'month' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Mes</label>
            <select
              value={localConfig.month}
              onChange={(e) => update({ month: e.target.value })}
              className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 cursor-pointer"
            >
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Año</label>
            <select
              value={localConfig.year}
              onChange={(e) => update({ year: e.target.value })}
              className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 cursor-pointer"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {localConfig.period === 'range' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Desde</label>
            <input
              type="date"
              value={localConfig.dateFrom}
              max={today}
              onChange={(e) => update({ dateFrom: e.target.value })}
              className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Hasta</label>
            <input
              type="date"
              value={localConfig.dateTo}
              max={today}
              onChange={(e) => update({ dateTo: e.target.value })}
              className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2"
            />
          </div>
        </div>
      )}

      {localConfig.period === 'year' && (
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">Año Escolar</label>
          <select
            value={localConfig.year}
            onChange={(e) => update({ year: e.target.value })}
            className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 cursor-pointer"
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
