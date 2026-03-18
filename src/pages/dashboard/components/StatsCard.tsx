interface StatsCardProps {
  title: string;
  value: string;
  icon: string;
  iconBg: string;
  trend: string;
  trendColor?: string;
}

export default function StatsCard({ title, value, icon, iconBg, trend, trendColor }: StatsCardProps) {
  return (
    <div className="bg-white rounded-xl p-3 md:p-5 hover:shadow-lg transition-shadow" style={{ border: '1px solid #E0E7FF' }}>
      <div className="flex items-start justify-between mb-2 md:mb-3">
        <div className="w-9 h-9 md:w-11 md:h-11 rounded-lg flex items-center justify-center" style={{ background: iconBg }}>
          <i className={`${icon} text-white text-lg md:text-xl`}></i>
        </div>
      </div>
      <h3 className="text-2xl md:text-3xl font-bold mb-1" style={{ color: '#0A1F5C' }}>{value}</h3>
      <p className="text-xs md:text-sm text-gray-500 mb-1 md:mb-2 truncate">{title}</p>
      <span className="text-xs font-semibold truncate block" style={{ color: trendColor || '#D4A017' }}>{trend}</span>
    </div>
  );
}