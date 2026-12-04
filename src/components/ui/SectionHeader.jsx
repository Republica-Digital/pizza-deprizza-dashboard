import { InsightPin } from '../editor/Insights'
import { motion } from 'framer-motion'

export function SectionHeader({ icon: Icon, title, subtitle, actions = null }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex items-center justify-between gap-3 flex-wrap"
      data-insight-anchor={`section-${title}`}
    >
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="dashboard-icon p-2.5">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold font-display text-white tracking-tight">{title} <InsightPin anchor={`section-${title}`} label={title} /></h1>
          {subtitle && <p className="text-white/55 text-sm mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions}
    </motion.div>
  )
}

export function EmptyState({ icon: Icon, title, message }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card rounded-2xl py-8 px-5 flex flex-col items-center text-center"
    >
      {Icon && (
        <div className="w-11 h-11 rounded-2xl bg-white/8 border border-white/10 flex items-center justify-center mb-4">
          <Icon className="w-5 h-5 text-white/40" />
        </div>
      )}
      <h3 className="text-base font-semibold text-white/85 mb-1">{title}</h3>
      {message && <p className="text-sm text-white/50 max-w-md">{message}</p>}
    </motion.div>
  )
}
