import { Zap, AlertCircle, CheckCircle2 } from 'lucide-react'

export function StatusBadge({ status, animate = false }) {
  const statusConfig = {
    online: { bg: 'bg-neon-green/10', text: 'text-neon-green', icon: CheckCircle2 },
    offline: { bg: 'bg-red-500/10', text: 'text-red-500', icon: AlertCircle },
    connecting: { bg: 'bg-yellow-400/10', text: 'text-yellow-400', icon: Zap },
  }

  const config = statusConfig[status] || statusConfig.offline
  const Icon = config.icon

  return (
    <div className={`${config.bg} ${config.text} flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-all ${animate ? 'animate-pulse' : ''}`}>
      <Icon size={14} />
      <span className="capitalize">{status}</span>
    </div>
  )
}
