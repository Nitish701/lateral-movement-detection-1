import { LayoutDashboard, Network, FileText, Settings, Package } from 'lucide-react'

export function Navigation({ activePage, setActivePage, sidebarOpen }) {
  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'connections', icon: Network, label: 'Connections' },
    { id: 'logs', icon: FileText, label: 'Logs' },
    { id: 'analytics', icon: Package, label: 'Analytics' },
    { id: 'settings', icon: Settings, label: 'Settings' }
  ]

  return (
    <>
      {navItems.map(item => (
        <button
          key={item.id}
          onClick={() => setActivePage(item.id)}
          className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg mb-2 transition-all transform hover:scale-105 ${
            activePage === item.id 
              ? 'bg-neon-green/15 text-neon-green border border-neon-green/30 shadow-lg shadow-neon-green/20' 
              : 'hover:bg-dark-border text-gray-400 hover:text-gray-200'
          }`}
        >
          <item.icon size={20} />
          {sidebarOpen && <span className="font-medium">{item.label}</span>}
        </button>
      ))}
    </>
  )
}
