export function PhaseTimeline({ phases, activeIndex }) {
  return (
    <div className="space-y-4">
      {phases.map((phase, index) => {
        const active = index === activeIndex
        const complete = index < activeIndex
        return (
          <div key={phase.title} className="flex items-center gap-4">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm font-semibold text-white">
              <span className={`${complete ? 'bg-neon-green text-black' : active ? 'bg-neon-blue text-white' : 'bg-white/5 text-secondary'} flex h-9 w-9 items-center justify-center rounded-full`}>{index + 1}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-4">
                <h4 className="text-sm font-semibold text-white">{phase.title}</h4>
                <span className={`rounded-full px-3 py-1 text-[11px] uppercase tracking-[0.3em] ${complete ? 'bg-neon-green/10 text-neon-green' : active ? 'bg-neon-blue/10 text-neon-blue' : 'bg-white/5 text-secondary'}`}>
                  {phase.status}
                </span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-white/10">
                <div className={`h-2 rounded-full ${complete ? 'w-full bg-neon-green' : active ? 'w-2/3 bg-neon-blue' : 'w-2/5 bg-white/20'}`} />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
