
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ChartDataPoint {
  day: string;
  presentes: number;
  tardanzas: number;
  faltas: number;
}

interface AttendanceChartProps {
  data: ChartDataPoint[];
}

export default function AttendanceChart({ data }: AttendanceChartProps) {
  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-gray-900">Asistencia Semanal</h3>
        <p className="text-sm text-gray-500 mt-1">Registro de asistencia de los últimos 7 días</p>
      </div>
      {data.every(d => d.presentes === 0 && d.tardanzas === 0 && d.faltas === 0) ? (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
            <i className="ri-bar-chart-line text-gray-300 text-3xl"></i>
          </div>
          <p className="text-sm text-gray-400">Aún no hay registros de asistencia</p>
          <p className="text-xs text-gray-300 mt-1">El gráfico se actualizará con cada escaneo</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="day" stroke="#9ca3af" style={{ fontSize: '12px' }} />
            <YAxis stroke="#9ca3af" style={{ fontSize: '12px' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '12px'
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Line type="monotone" dataKey="presentes" stroke="#14b8a6" strokeWidth={2} name="Presentes" dot={{ r: 4 }} />
            <Line type="monotone" dataKey="tardanzas" stroke="#f59e0b" strokeWidth={2} name="Tardanzas" dot={{ r: 4 }} />
            <Line type="monotone" dataKey="faltas" stroke="#ef4444" strokeWidth={2} name="Faltas" dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
