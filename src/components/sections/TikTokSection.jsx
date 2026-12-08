import {socialAttribution} from '../../utils/pizzaAttribution.js'
import {hasMetric} from '../../utils/metricAvailability.js'
import {hasPlatformHistory} from '../../utils/availableDashboardHistory.js'
import { Music2, Users, Eye, Heart, TrendingUp, Megaphone, Play, LineChart } from 'lucide-react'
import { KPICard, KPICardSkeleton } from '../ui/KPICard'
import { SectionHeader, EmptyState } from '../ui/SectionHeader'

import { PlatformInsightsCard, mergeLegacyObservations } from '../ui/EditorialInsights'
import { TopPostsSection } from '../ui/PostCard'
import { safeNumber, prevMonth, pctChange } from '../../utils/format'
import { PaidMediaSection } from './SocialSection'
import { PlatformSubnav } from '../ui/PlatformSubnav'
import { useNavigate } from 'react-router-dom'

const ACCENT = '#a855f7'

export function TikTokSection({
  data, campanas = [], allCampanas = [], proyecciones = [], topPosts = [],
  observaciones, historical = [], loading, hallazgos = [], paidData,
}) {
  const activeMonth = data?.mes || null
  const navigate = useNavigate()
  const marcaId = 'pizza-deprizza'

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
        <SectionHeader icon={Music2} title="TikTok" subtitle="Sin datos para este mes" accentColor={ACCENT} />
        <EmptyState icon={Music2} title="Sin datos disponibles"
          message="No hay información registrada para TikTok en el mes seleccionado." />
      </div>
    )
  }

  const engagement = (Math.floor(safeNumber(data.engagement_rate, NaN) * 10000) / 100).toFixed(2)

  const pm = prevMonth(data?.mes)
  const prevData = (historical || []).find(r => r.mes === pm)
  const prevEngagement = prevData ? (Math.floor(safeNumber(prevData.engagement_rate) * 10000) / 100) : null
  const yearMonth = activeMonth ? `${Number(String(activeMonth).slice(0, 4)) - 1}-${String(activeMonth).slice(5, 7)}` : null
  const yearData = (historical || []).find(r => r.mes === yearMonth)
  const yearEngagement = yearData ? (Math.floor(safeNumber(yearData.engagement_rate) * 10000) / 100) : null



  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <SectionHeader icon={Music2} title="TikTok" subtitle="Métricas de video corto" accentColor={ACCENT} />
        <PlatformSubnav platform="tiktok" accent={ACCENT} />
      </div>

      <PlatformInsightsCard
        items={mergeLegacyObservations(
          (hallazgos || []).filter(h => String(h.seccion || '').toLowerCase() === 'tiktok'),
          (observaciones || []).filter(o => String(o.seccion || '').toLowerCase() === 'tiktok')
        )}
        accent={ACCENT}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Seguidores"       value={data.seguidores}        icon={Users}      accentColor={ACCENT}     variation={pctChange(data.seguidores, prevData?.seguidores)} variationYear={pctChange(data.seguidores, yearData?.seguidores)} delay={0} />
        <KPICard attribution={socialAttribution(paidData, data, 'views')} title="Views"            value={data.views}             icon={Play}       accentColor="#f97316"    variation={pctChange(data.views, prevData?.views)} variationYear={pctChange(data.views, yearData?.views)} delay={1} />
        <KPICard attribution={socialAttribution(paidData, data, 'reproducciones_completas')} title="Reproducciones completas"        value={data.reproducciones_completas}          icon={Eye}        accentColor="#a78bfa"    variation={pctChange(data.reproducciones_completas, prevData?.reproducciones_completas)} variationYear={pctChange(data.reproducciones_completas, yearData?.reproducciones_completas)} delay={2} />
        <KPICard attribution={socialAttribution(paidData, data, 'interacciones')} title="Interacciones"    value={data.interacciones}     icon={Heart}      accentColor="#f43f5e"    variation={pctChange(data.interacciones, prevData?.interacciones)} variationYear={pctChange(data.interacciones, yearData?.interacciones)} delay={3} />
      </div>

      {data.vtr !== undefined && <KPICard attribution={socialAttribution(paidData, data, 'vtr')} title="VTR completo" value={data.vtr * 100} suffix="%" icon={Eye} accentColor="#a78bfa" formatter={v => Number(v).toFixed(2)} variation={pctChange(data.vtr, prevData?.vtr)} variationYear={pctChange(data.vtr, yearData?.vtr)} />}

      {[
        hasMetric(data.engagement_rate),
        hasMetric(data.nuevos_seguidores),
        hasMetric(data.publicaciones),
      ].some(Boolean) && (
        <div className="grid grid-cols-3 gap-4">
          {hasMetric(data.engagement_rate) && (
            <KPICard attribution={socialAttribution(paidData, data, 'engagement_rate')} title="Engagement" value={hasMetric(data.engagement_rate) ? engagement : null} suffix="%" icon={TrendingUp}
              accentColor="#22c55e" formatter={v => v} variation={pctChange(parseFloat(engagement), prevEngagement)} variationYear={pctChange(parseFloat(engagement), yearEngagement)} delay={4} />
          )}
          {hasMetric(data.nuevos_seguidores) && (
            <KPICard attribution={socialAttribution(paidData, data, 'nuevos_seguidores')} title="Nuevos Seguidores" value={data.nuevos_seguidores}
              icon={Users} accentColor={ACCENT} variation={pctChange(data.nuevos_seguidores, prevData?.nuevos_seguidores)} variationYear={pctChange(data.nuevos_seguidores, yearData?.nuevos_seguidores)} delay={5} />
          )}
          {hasMetric(data.publicaciones) && (
            <KPICard attribution={socialAttribution(paidData, data, 'publicaciones')} title="Publicaciones" value={data.publicaciones}
              icon={Megaphone} accentColor="#a78bfa" variation={pctChange(data.publicaciones, prevData?.publicaciones)} delay={6} />
          )}
        </div>
      )}

      {hasPlatformHistory(historical, allCampanas, 'tiktok', data.mes) && (
        <button type="button" className="dashboard-history-link"
          onClick={() => navigate(`/dashboard/${marcaId}/${'tiktok'}/historico`)}>
          <LineChart size={16} /> Ver histórico
        </button>
      )}

    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════
// Wrappers de ruta: pestañas "Paid Media" y "Top Post" (TikTok)
// ═══════════════════════════════════════════════════════════════════════════════
export function TikTokPaidMediaSection({
  data, month, campanas = [], allCampanas = [], proyecciones = [],
  observaciones, loading, hallazgos = [],
}) {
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
        <SectionHeader icon={Music2} title="TikTok" subtitle="Paid Media" accentColor={ACCENT} />
        <PlatformSubnav platform="tiktok" accent={ACCENT} />
      </div>

      <PaidMediaSection
        platform="tiktok"
        month={activeMonth}
        campanas={campanas}
        allCampanas={allCampanas}
        proyecciones={proyecciones}
        accent={ACCENT}
        hallazgos={hallazgos}
        observaciones={observaciones}
      />
    </div>
  )
}

export function TikTokTopPostSection({ topPosts = [], loading }) {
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
        <SectionHeader icon={Music2} title="TikTok" subtitle="Top Post" accentColor={ACCENT} />
        <PlatformSubnav platform="tiktok" accent={ACCENT} />
      </div>

      <TopPostsSection posts={topPosts} platform="tiktok" />
    </div>
  )
}
