import {PaidMediaExplorer} from '../ui/PaidMediaExplorer'
import { Facebook, Instagram, Users, Eye, Heart, TrendingUp, Megaphone, LineChart } from 'lucide-react'
import { KPICard, KPICardSkeleton } from '../ui/KPICard'
import { SectionHeader, EmptyState } from '../ui/SectionHeader'
import { PlatformInsightsCard, PaidMediaExecutiveCard, BreakdownInsightsAccordion, mergeLegacyObservations } from '../ui/EditorialInsights'
import { TopPostsSection } from '../ui/PostCard'
import { PlatformSubnav } from '../ui/PlatformSubnav'
import { safeNumber, prevMonth, pctChange } from '../../utils/format'
import { useNavigate } from 'react-router-dom'

const PLATFORM_CONFIG = {
  meta: { icon: Megaphone, accent: '#f48416', label: 'Campañas híbridas', paidOnly: true },
  facebook:  { icon: Facebook,  accent: '#3b82f6', label: 'Facebook' },
    instagram: { icon: Instagram, accent: '#f97316', label: 'Instagram' },
}

export function PaidMediaSection({platform, month, campanas = [], allCampanas = [], proyecciones = [], hallazgos = [], observaciones = []}) {
  const legacy = suffix => mergeLegacyObservations(
    hallazgos.filter(row => String(row.seccion || '').toLowerCase() === `${platform}-paid${suffix}`),
    observaciones.filter(row => String(row.seccion || '').toLowerCase() === `${platform}-paid${suffix}`)
  )
  const executive = legacy('')
  const breakdown = legacy('-desglose')
  return <PaidMediaExplorer key={`${platform}-${month}`} platform={platform} month={month}
    campaigns={campanas} allCampaigns={allCampanas} projections={proyecciones}
    executive={executive.length ? <PaidMediaExecutiveCard items={executive} accent="#f48416"/> : null}
    breakdownNotes={breakdown.length ? <BreakdownInsightsAccordion items={breakdown} accent="#f48416"/> : null}/>
}

export function SocialSection({
  platform, data, campanas = [], allCampanas = [], proyecciones = [], topPosts = [],
  observaciones, historical = [], loading, hallazgos = [],
}) {
  const cfg = PLATFORM_CONFIG[platform] || PLATFORM_CONFIG.facebook
  const navigate = useNavigate()
  const marcaId = 'pizza-deprizza'
  const activeMonth = data?.mes || null

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <SectionHeader icon={cfg.icon} title={cfg.label} subtitle="Sin datos para este mes" accentColor={cfg.accent} />
        <EmptyState icon={cfg.icon} title="Sin datos disponibles"
          message="No hay información registrada para esta plataforma en el mes seleccionado." />
      </div>
    )
  }

  const engagement = (Math.floor(safeNumber(data.engagement_rate) * 10000) / 100).toFixed(2)

  // Previous month data for variation badges
  const pm = prevMonth(data?.mes)
  const prevData = (historical || []).find(r => r.mes === pm)
  const prevEngagement = prevData ? (Math.floor(safeNumber(prevData.engagement_rate) * 10000) / 100) : null
  const yearMonth = activeMonth ? `${Number(String(activeMonth).slice(0, 4)) - 1}-${String(activeMonth).slice(5, 7)}` : null
  const yearData = (historical || []).find(r => r.mes === yearMonth)
  const yearEngagement = yearData ? (Math.floor(safeNumber(yearData.engagement_rate) * 10000) / 100) : null



  const primaryKpis = [
    { key: 'seguidores',    title: 'Seguidores',    value: safeNumber(data.seguidores),    icon: Users,      accent: cfg.accent, variation: pctChange(data.seguidores, prevData?.seguidores), variationYear: pctChange(data.seguidores, yearData?.seguidores) },
    { key: 'alcance',       title: 'Alcance',       value: safeNumber(data.alcance),       icon: Eye,        accent: '#22d3ee',  variation: pctChange(data.alcance, prevData?.alcance), variationYear: pctChange(data.alcance, yearData?.alcance) },
    { key: 'interacciones', title: 'Interacciones', value: safeNumber(data.interacciones), icon: Heart,      accent: '#ec4899',  variation: pctChange(data.interacciones, prevData?.interacciones), variationYear: pctChange(data.interacciones, yearData?.interacciones) },
    { key: 'engagement',    title: 'Engagement',    value: engagement,                     icon: TrendingUp, accent: '#22c55e', suffix: '%', fmt: v => v, variation: pctChange(parseFloat(engagement), prevEngagement), variationYear: pctChange(parseFloat(engagement), yearEngagement) },
  ]

  const secondaryKpis = [
    { key: 'nuevos_seguidores', title: 'Nuevos Seguidores', value: safeNumber(data.nuevos_seguidores), icon: Users,     accent: cfg.accent },
    { key: 'publicaciones',     title: 'Publicaciones',     value: safeNumber(data.publicaciones),     icon: Megaphone, accent: '#a78bfa' },
    { key: 'impresiones',       title: 'Impresiones',       value: safeNumber(data.impresiones),       icon: Eye,       accent: '#22d3ee' },
  ].filter(k => k.value > 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <SectionHeader icon={cfg.icon} title={cfg.label} subtitle="Métricas de desempeño" accentColor={cfg.accent} />
        <PlatformSubnav platform={platform} accent={cfg.accent} />
      </div>

      <PlatformInsightsCard
        items={mergeLegacyObservations(
          (hallazgos || []).filter(h => String(h.seccion || '').toLowerCase() === platform),
          (observaciones || []).filter(o => String(o.seccion || '').toLowerCase() === platform)
        )}
        accent={cfg.accent}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {primaryKpis.map((k, i) => (
          <KPICard key={k.key} title={k.title} value={k.value} icon={k.icon}
            accentColor={k.accent} suffix={k.suffix} formatter={k.fmt} variation={k.variation} variationYear={k.variationYear} delay={i} />
        ))}
      </div>

      {secondaryKpis.length > 0 && (
        <div className={`grid gap-4 ${
          secondaryKpis.length === 1 ? 'grid-cols-1 sm:max-w-xs' :
          secondaryKpis.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {secondaryKpis.map((k, i) => (
            <KPICard key={k.key} title={k.title} value={k.value} icon={k.icon}
              accentColor={k.accent} delay={4 + i} />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 flex-wrap rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${cfg.accent}18`, border: `1px solid ${cfg.accent}30` }}>
            <LineChart className="w-4 h-4" style={{ color: cfg.accent }} />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">¿Quieres analizar el histórico?</p>
            <p className="text-xs text-white/45">Consulta fanpage y Paid Media por mes, con selección de KPIs.</p>
          </div>
        </div>
        <button
          onClick={() => navigate(`/dashboard/${marcaId}/${platform}/historico`)}
          className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white border transition hover:scale-[1.01]"
          style={{ background: `${cfg.accent}18`, borderColor: `${cfg.accent}55` }}
        >Ver histórico →</button>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// Wrappers de ruta: pestañas "Paid Media" y "Top Post" (Facebook / Instagram)
// ═══════════════════════════════════════════════════════════════════════════════
export function SocialPaidMediaSection({
  platform, data, month, campanas = [], allCampanas = [], proyecciones = [],
  observaciones, loading, hallazgos = [],
}) {
  const cfg = PLATFORM_CONFIG[platform] || PLATFORM_CONFIG.facebook
  const activeMonth = month || data?.mes || null

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <SectionHeader icon={cfg.icon} title={cfg.label} subtitle="Paid Media" accentColor={cfg.accent} />
        {!cfg.paidOnly && <PlatformSubnav platform={platform} accent={cfg.accent} />}
      </div>

      <PaidMediaSection
        platform={platform}
        month={activeMonth}
        campanas={campanas}
        allCampanas={allCampanas}
        proyecciones={proyecciones}
        accent={cfg.accent}
        hallazgos={hallazgos}
        observaciones={observaciones}
      />
    </div>
  )
}

export function SocialTopPostSection({ platform, topPosts = [], loading }) {
  const cfg = PLATFORM_CONFIG[platform] || PLATFORM_CONFIG.facebook

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <KPICardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <SectionHeader icon={cfg.icon} title={cfg.label} subtitle="Top Post" accentColor={cfg.accent} />
        <PlatformSubnav platform={platform} accent={cfg.accent} />
      </div>

      <TopPostsSection posts={topPosts} platform={platform} />
    </div>
  )
}
