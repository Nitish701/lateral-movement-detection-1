export function StatCard({ label, value, icon: Icon, color = 'neon-green', trend = null }) {
  return (
    <div className="stat-card group">
      <div className="flex items-center justify-between mb-3">
        <span className="text-gray-400 text-sm font-medium">{label}</span>
        {Icon && <Icon className={`w-5 h-5 text-${color} group-hover:animate-pulse`} />}
      </div>
      <div className={`text-3xl font-bold font-display text-${color} mb-2`}>{value}</div>
      {trend && (
        <div className={`text-xs ${trend > 0 ? 'text-neon-green' : 'text-red-500'}`}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last hour
        </div>
      )}
    </div>
  )
}
