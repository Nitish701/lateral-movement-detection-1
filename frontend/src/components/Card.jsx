export function Card({ children, className = '', hover = true }) {
  return (
    <div className={`bg-[#12121a] border border-[#1a1a2e] rounded-xl p-5 transition-all duration-300 ${hover ? 'hover:border-[#00ff88]/30 hover:shadow-lg hover:shadow-[#00ff88]/10' : ''} ${className}`}>
      {children}
    </div>
  )
}

export function CardHeader({ title, icon: Icon, subtitle = null }) {
  return (
    <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1a1a2e]">
      <div className="flex items-center gap-3">
        {Icon && <Icon className="w-5 h-5 text-[#00ff88]" />}
        <div>
          <h3 className="text-lg font-semibold font-['Space_Grotesk']">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {Icon && <Icon className="w-16 h-16 text-gray-600 mb-4" />}
      <h3 className="text-lg font-semibold text-gray-400 mb-2 font-display">{title}</h3>
      <p className="text-sm text-gray-500 mb-4">{description}</p>
      {action}
    </div>
  )
}
