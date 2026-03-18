
interface Props {
  total: number;
  presentes: number;
  tardanzas: number;
  faltas: number;
}

export default function AttendanceSummaryStats({ total, presentes, tardanzas, faltas }: Props) {
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const stats = [
    { label: 'Días Registrados', value: total, icon: 'ri-calendar-check-line', color: '#071544', bg: '#EEF2FF' },
    { label: 'Presente', value: presentes, icon: 'ri-checkbox-circle-line', color: '#059669', bg: '#ECFDF5', pct: pct(presentes) },
    { label: 'Tardanza', value: tardanzas, icon: 'ri-time-line', color: '#D97706', bg: '#FFFBEB', pct: pct(tardanzas) },
    { label: 'Falta', value: faltas, icon: 'ri-close-circle-line', color: '#DC2626', bg: '#FEF2F2', pct: pct(faltas) },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((s) => (
        <div key={s.label} className="rounded-xl p-4 border border-gray-100" style={{ background: s.bg }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: s.color + '20' }}>
              <i className={`${s.icon} text-base`} style={{ color: s.color }}></i>
            </div>
            <span className="text-xs font-medium text-gray-600">{s.label}</span>
          </div>
          <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
          {'pct' in s && (
            <div className="mt-2">
              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${s.pct}%`, background: s.color }}></div>
              </div>
              <p className="text-xs mt-1 font-semibold" style={{ color: s.color }}>{s.pct}%</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
