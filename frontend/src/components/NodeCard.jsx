import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react'

const statusConfig = {
  safe: {
    label: 'Secure',
    tone: 'text-[#00ff88]',
    icon: ShieldCheck,
    badge: 'bg-green-100',
  },
  suspicious: {
    label: 'Suspicious',
    tone: 'text-[#ffaa00]',
    icon: AlertTriangle,
    badge: 'bg-yellow-100',
  },
  infected: {
    label: 'Compromised',
    tone: 'text-[#ff4444]',
    icon: ShieldAlert,
    badge: 'bg-red-100',
  },
  isolated: {
    label: 'Isolated',
    tone: 'text-[#00aaff]',
    icon: ShieldCheck,
    badge: 'bg-blue-100',
  },
}

export function NodeCard({ node, onQuarantine }) {
  const config = statusConfig[node.status] || statusConfig.suspicious

  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-[0_0_40px_rgba(0,0,0,0.12)] backdrop-blur-xl transition hover:border-neon-green/30 hover:shadow-neon-green/10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.32em] text-secondary/70">{node.ip}</p>
          <h3 className="mt-2 text-lg font-semibold text-white">{node.name}</h3>
          <p className="mt-1 text-sm text-secondary">{node.location}</p>
        </div>
        <div className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] ${config.badge} ${config.tone}`}>{config.label}</div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white/5 p-3 text-sm text-secondary">
          <p className="text-[10px] uppercase tracking-[0.35em] text-secondary/70">CPU</p>
          <p className="mt-2 text-xl font-semibold text-white">{node.cpu}%</p>
        </div>
        <div className="rounded-2xl bg-white/5 p-3 text-sm text-secondary">
          <p className="text-[10px] uppercase tracking-[0.35em] text-secondary/70">Net</p>
          <p className="mt-2 text-xl font-semibold text-white">{node.network}%</p>
        </div>
        <div className="rounded-2xl bg-white/5 p-3 text-sm text-secondary">
          <p className="text-[10px] uppercase tracking-[0.35em] text-secondary/70">Health</p>
          <p className="mt-2 text-xl font-semibold text-white">{node.health}%</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onQuarantine(node.id)}
          className="btn-ghost w-full rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-white transition hover:border-neon-blue/30 hover:bg-neon-blue/10 sm:w-auto"
        >
          Quarantine
        </button>
        <div className="flex items-center gap-2 text-xs text-secondary">
          <config.icon className="h-4 w-4" />
          <span>{node.status}</span>
        </div>
      </div>
    </div>
  )
}
