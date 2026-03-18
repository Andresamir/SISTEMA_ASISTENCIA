import { useState } from 'react';

export interface ReportFiltersState {
  mode: 'daily' | 'range';
  date: string;
  dateFrom: string;
  dateTo: string;
  grade: string;
  section: string;
  status: string;
  level: string;
  shift: string;
}

interface ReportFiltersProps {
  filters: ReportFiltersState;
  onChange: (f: ReportFiltersState) => void;
  grades: string[];
  sections: string[];
}

export default function ReportFilters({ filters, onChange, grades, sections }: ReportFiltersProps) {
  const today = new Date().toISOString().split('T')[0];
  const set = (key: keyof ReportFiltersState, value: string) =>
    onChange({ ...filters, [key]: value });

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 flex items-center justify-center">
          <i className="ri-filter-3-line text-teal-600 text-lg"></i>
        </div>
        <h3 className="text-sm font-bold text-gray-800">Filtros del Reporte</h3>
      </div>

      {/* Modo */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit mb-5">
        <button
          onClick={() => set('mode', 'daily')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            filters.mode === 'daily' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <i className="ri-calendar-check-line mr-1.5"></i>
          Día específico
        </button>
        <button
          onClick={() => set('mode', 'range')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            filters.mode === 'range' ? 'bg-white text-teal-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <i className="ri-calendar-2-line mr-1.5"></i>
          Rango de fechas
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Fecha(s) */}
        {filters.mode === 'daily' ? (
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Fecha</label>
            <input
              type="date"
              value={filters.date}
              max={today}
              onChange={(e) => set('date', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent cursor-pointer"
            />
          </div>
        ) : (
          <>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Desde</label>
              <input
                type="date"
                value={filters.dateFrom}
                max={today}
                onChange={(e) => set('dateFrom', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Hasta</label>
              <input
                type="date"
                value={filters.dateTo}
                max={today}
                onChange={(e) => set('dateTo', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent cursor-pointer"
              />
            </div>
          </>
        )}

        {/* Nivel */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Nivel</label>
          <select
            value={filters.level}
            onChange={(e) => set('level', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option value="">Todos</option>
            <option value="Primaria">Primaria</option>
            <option value="Secundaria">Secundaria</option>
          </select>
        </div>

        {/* Turno */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Turno</label>
          <select
            value={filters.shift}
            onChange={(e) => set('shift', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option value="">Todos</option>
            <option value="Mañana">Mañana</option>
            <option value="Tarde">Tarde</option>
          </select>
        </div>

        {/* Grado */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Grado</label>
          <select
            value={filters.grade}
            onChange={(e) => set('grade', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option value="">Todos</option>
            {grades.map((g) => (
              <option key={g} value={g}>{g}°</option>
            ))}
          </select>
        </div>

        {/* Sección */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Sección</label>
          <select
            value={filters.section}
            onChange={(e) => set('section', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option value="">Todas</option>
            {sections.map((s) => (
              <option key={s} value={s}>Sección {s}</option>
            ))}
          </select>
        </div>

        {/* Estado */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Estado</label>
          <select
            value={filters.status}
            onChange={(e) => set('status', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 cursor-pointer"
          >
            <option value="">Todos</option>
            <option value="Presente">Presente</option>
            <option value="Tardanza">Tardanza</option>
            <option value="Falta">Falta</option>
          </select>
        </div>
      </div>
    </div>
  );
}