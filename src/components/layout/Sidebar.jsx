import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Facebook, Instagram, Music2, Megaphone,
  MessageSquare, Sparkles, ChevronLeft, ChevronRight, ArrowLeft,
  LineChart,
} from 'lucide-react'
import { BrandLogo } from '../ui/BrandLogo'

const ALL_NAV_ITEMS = [
  { to: 'overview',     label: 'Resumen',      icon: LayoutDashboard, feature: null },
  { to: 'facebook',     label: 'Facebook',     icon: Facebook,        feature: null },
  { to: 'instagram',    label: 'Instagram',    icon: Instagram,       feature: null },
  { to: 'meta',         label: 'Meta',         icon: Megaphone,       feature: null },
  { to: 'tiktok',       label: 'TikTok',       icon: Music2,          feature: null },
  { to: 'sentiment',    label: 'Sentiment',    icon: MessageSquare,   feature: 'sentiment' },
  { to: 'hallazgos',    label: 'Aprendizajes y recomendaciones',    icon: Sparkles,        feature: null },
  { to: 'proyecciones', label: 'Proyecciones', icon: LineChart,       feature: null },
]

const MONTH_ONLY_ITEMS = new Set(['sentiment', 'hallazgos'])

export function Sidebar({ brandConfig, theme, collapsed, setCollapsed, features = {}, showMonthOnly = true }) {
  const marcaId = 'pizza-deprizza'

  const navItems = ALL_NAV_ITEMS.filter(item => {
    if (item.feature && features[item.feature] === false) return false
    if (!showMonthOnly && MONTH_ONLY_ITEMS.has(item.to)) return false
    return true
  })

  return (
    <aside
      className="dashboard-sidebar fixed left-0 z-30 transition-all duration-300 sidebar-hideable"
      data-collapsed={collapsed}
      style={{
        background: '#100f0f',
        borderRight: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div className="flex flex-col h-full p-4">
        <div className={`flex items-center min-h-[48px] mb-4 px-1 ${collapsed ? 'justify-center' : ''}`}>
          <BrandLogo compact={collapsed} className={collapsed ? 'sidebar-logo sidebar-logo-collapsed' : 'sidebar-logo'} />
        </div>



        <nav className="flex-1 space-y-1 overflow-y-auto -mx-2 px-2">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                aria-label={item.label}
                title={collapsed ? item.label : undefined}
                to={`/dashboard/${marcaId}/${item.to}`}
                onClick={() => { if (window.matchMedia('(max-width: 767px)').matches) setCollapsed(true) }}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                    isActive ? 'text-white' : 'text-white/55 hover:text-white hover:bg-white/5'
                  } ${collapsed ? 'justify-center' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.div
                        layoutId="active-pill"
                        className="absolute inset-0 rounded-xl"
                        style={{
                          background: `${theme.primary}1f`,
                          border: `1px solid ${theme.primary}55`,
                        }}
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                      />
                    )}
                    <Icon className="w-4 h-4 flex-shrink-0 relative" />
                    {!collapsed && <span className="relative">{item.label}</span>}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
          className="mt-4 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-white/40 hover:text-white hover:bg-white/5 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Contraer</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
