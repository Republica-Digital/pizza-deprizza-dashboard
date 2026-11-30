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
      className={`fixed top-[46px] left-0 h-[calc(100vh-46px)] z-30 transition-all duration-300 sidebar-hideable ${
        collapsed ? 'w-20' : 'w-[260px]'
      }`}
      style={{
        background: theme.sidebarBg || 'rgba(0,0,0,0.40)',
        backdropFilter: 'blur(24px) saturate(180%)',
        borderRight: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div className="flex flex-col h-full p-4">
        <div className={`flex items-center min-h-[60px] mb-6 mt-1 px-1 ${collapsed ? 'justify-center' : ''}`}>
          <BrandLogo compact={collapsed} className={collapsed ? 'sidebar-logo sidebar-logo-collapsed' : 'sidebar-logo'} />
        </div>



        <nav className="flex-1 space-y-1 overflow-y-auto -mx-2 px-2">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={`/dashboard/${marcaId}/${item.to}`}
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
                          background: `linear-gradient(135deg, ${theme.primary}33, ${theme.primary}11)`,
                          border: `1px solid ${theme.primary}55`,
                          boxShadow: `0 4px 16px -4px ${theme.primary}55`,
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
