interface ReportSummaryCardsProps {
  total: number;
  presentes: number;
  tardanzas: number;
  faltas: number;
  totalStudents: number;
  workingDays?: number;
}

export default function ReportSummaryCards({
  total,
  presentes,
  tardanzas,
  faltas,
  totalStudents,
  workingDays = 0,
}: ReportSummaryCardsProps) {
  // Base de cálculo: días hábiles × alumnos (si aplica), o total de registros esperados
  const base = workingDays > 0 && totalStudents > 0 ? workingDays * totalStudents : total || 1;
  const attendancePct = base > 0 ? Math.round((presentes / base) * 100) : 0;
  const tardanzaPct   = base > 0 ? Math.round((tardanzas / base) * 100) : 0;
  const faltaPct      = base > 0 ? Math.round((faltas / base) * 100) : 0;

  const cards = [
    {
      label: 'Total Registros',
      value: total,
      icon: 'ri-file-list-3-line',
      bg: 'bg-teal-50',
      iconBg: 'bg-teal-500',
      text: 'text-teal-700',
      sub: workingDays > 0
        ? `${workingDays} día${workingDays !== 1 ? 's' : ''} hábil${workingDays !== 1 ? 'es' : ''} · ${totalStudents} alumnos`
        : `de ${totalStudents} alumnos activos`,
    },
    {
      label: 'Presentes',
      value: presentes,
      icon: 'ri-checkbox-circle-line',
      bg: 'bg-green-50',
      iconBg: 'bg-green-500',
      text: 'text-green-700',
      sub: `${attendancePct}% de asistencia`,
    },
    {
      label: 'Tardanzas',
      value: tardanzas,
      icon: 'ri-time-line',
      bg: 'bg-amber-50',
      iconBg: 'bg-amber-500',
      text: 'text-amber-700',
      sub: `${tardanzaPct}% del período`,
    },
    {
      label: 'Faltas',
      value: faltas,
      icon: 'ri-close-circle-line',
      bg: 'bg-red-50',
      iconBg: 'bg-red-500',
      text: 'text-red-700',
      sub: `${faltaPct}% del período`,
    },
  ];

  return (
    <div className="space-y-2">
      {workingDays > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 bg-teal-50 border border-teal-200 rounded-lg">
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
            <i className="ri-calendar-2-line text-teal-600 text-sm"></i>
          </div>
          <p className="text-xs text-teal-800">
            Porcentajes calculados sobre <strong>{workingDays} día{workingDays !== 1 ? 's' : ''} hábil{workingDays !== 1 ? 'es' : ''}</strong> del período ×{' '}
            <strong>{totalStudents} alumno{totalStudents !== 1 ? 's' : ''}</strong> = <strong>{base} asistencias esperadas</strong>
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className={`${c.bg} rounded-xl border border-gray-200 p-5`}>
            <div className="flex items-start justify-between mb-3">
              <div className={`w-10 h-10 ${c.iconBg} rounded-lg flex items-center justify-center`}>
                <i className={`${c.icon} text-white text-xl`}></i>
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{c.value}</p>
            <p className={`text-xs font-semibold ${c.text} mt-0.5`}>{c.label}</p>
            <p className="text-xs text-gray-500 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
