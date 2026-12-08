import {hasMetric} from '../../utils/metricAvailability.js'
import {accountAttribution} from '../../utils/pizzaAttribution.js'
import { Users, UserPlus, Eye, Play, Heart, Megaphone, TrendingUp } from 'lucide-react'
import { KPICard, KPICardSkeleton } from '../ui/KPICard'
import { SectionHeader } from '../ui/SectionHeader'
import { ChartCard } from '../ui/Charts'
import { AccountHistoricalCarousel } from './Historical'
import { KeyFindingsStrip, mergeLegacyObservations } from '../ui/EditorialInsights'
import { SentimentGauge } from '../ui/SentimentGauge'
import { safeNumber, formatCurrency, prevMonth, pctChange } from '../../utils/format'

const platformKeys = ['facebook', 'instagram', 'tiktok']
const socialCards = [
  { key: 'alcance', title: 'Alcance', icon: Eye, accent: '#22d3ee', anchorTitle: 'Alcance y reproducciones' },
  { key: 'views', title: 'Reproducciones de video', anchorTitle: 'Visualizaciones', icon: Play, accent: '#a78bfa' },
  { key: 'interacciones', title: 'Interacciones', icon: Heart, accent: '#ec4899' },
  { key: 'seguidores', title: 'Seguidores Totales', icon: Users },
  { key: 'nuevos_seguidores', title: 'Nuevos seguidores acumulados', icon: UserPlus },
]

function sumPlatformMetric(period, key) {
  const values = platformKeys.map(platform => period[platform]?.[key]).filter(hasMetric)
  return values.length ? values.reduce((sum, value) => sum + Number(value), 0) : null
}

export function Overview({ data, historical, selectedMonth, loading, theme, features, hallazgos = [], observaciones = [], allCampanas = [], allGoogleAds = [] }) {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(socialCards.length + 1)].map((_, i) => <KPICardSkeleton key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-80 rounded-2xl skeleton" />
          <div className="h-80 rounded-2xl skeleton" />
        </div>
      </div>
    )
  }

  const sentiment = data.sentiment
  const showGoogleAds = features?.googleAds !== false
  
  // Inversión comes from Campañas + Google Ads (not platform sheets)
  const campInversion = (data.campanas || []).reduce((s, r) => s + safeNumber(r.inversion), 0)
  const gadsInversion = showGoogleAds ? (data.googleAds || []).reduce((s, r) => s + safeNumber(r.inversion), 0) : 0
  const totalInversion = campInversion + gadsInversion

  // Previous month aggregation for variation badges
  const pm = prevMonth(selectedMonth)
  const py = selectedMonth ? `${Number(String(selectedMonth).slice(0, 4)) - 1}-${String(selectedMonth).slice(5, 7)}` : null
  const rowsFor = month => Object.fromEntries(platformKeys.map(platform => [
    platform, (historical[platform] || []).find(row => row.mes === month),
  ]))
  const previous = rowsFor(pm)
  const previousYear = rowsFor(py)
  const prevInversion     = (allCampanas || []).filter(r => r.mes === pm).reduce((s, r) => s + safeNumber(r.inversion), 0) +
    (showGoogleAds ? (allGoogleAds || []).filter(r => r.mes === pm).reduce((s, r) => s + safeNumber(r.inversion), 0) : 0)

  const yearInversion = (allCampanas || []).filter(r => r.mes === py).reduce((s, r) => s + safeNumber(r.inversion), 0) +
    (showGoogleAds ? (allGoogleAds || []).filter(r => r.mes === py).reduce((s, r) => s + safeNumber(r.inversion), 0) : 0)

  // Investment distribution (from Campañas grouped by platform)
  const campByPlat = {}
  for (const c of (data.campanas || [])) {
    const p = String(c.plataforma || c._platform || '').toLowerCase()
    if (!campByPlat[p]) campByPlat[p] = 0
    campByPlat[p] += safeNumber(c.inversion)
  }
  const investmentData = [
    { name: 'Meta · Híbridas', value: campByPlat['meta'] || 0 },
    { name: 'Facebook', value: campByPlat['facebook'] || 0 },
    { name: 'Instagram', value: campByPlat['instagram'] || 0 },
    { name: 'TikTok', value: campByPlat['tiktok'] || 0 },
    ...(showGoogleAds ? [{
      name: 'Google Ads',
      value: gadsInversion,
    }] : []),
  ].filter(d => d.value > 0).sort((a, b) => b.value - a.value)
  const distributedInvestment = investmentData.reduce((sum, row) => sum + row.value, 0)


  const editorialHallazgos = mergeLegacyObservations(
    (hallazgos || []).filter(h => String(h.seccion || '').toLowerCase() === 'overview'),
    (observaciones || []).filter(o => String(o.seccion || '').toLowerCase() === 'overview')
  )


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <SectionHeader
          icon={TrendingUp}
          title="Resumen Ejecutivo"
          subtitle="Vista general del desempeño del mes"
          accentColor={theme.primary}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {socialCards.map(({ key, title, anchorTitle, icon, accent }, index) => {
          const value = sumPlatformMetric(data, key)
          return <KPICard key={key} title={title} anchorTitle={anchorTitle} value={value} icon={icon}
            accentColor={accent || theme.primary}
            variation={pctChange(value, sumPlatformMetric(previous, key))}
            variationYear={pctChange(value, sumPlatformMetric(previousYear, key))}
            attribution={accountAttribution(data, key, value)} delay={index} />
        })}
        <KPICard title="Inversión Total" value={([...(data.campanas||[]),...(showGoogleAds?data.googleAds||[]:[])].some(row=>hasMetric(row.inversion))) ? totalInversion : null}
          icon={Megaphone} accentColor="#f59e0b" variation={pctChange(totalInversion, prevInversion)} variationYear={pctChange(totalInversion, yearInversion)} formatter={formatCurrency} delay={socialCards.length} />
      </div>

      {editorialHallazgos.length > 0 && (
        <KeyFindingsStrip items={editorialHallazgos} accent={theme.primary} max={3} />
      )}

      <div className="dashboard-overview-charts">
        {distributedInvestment > 0 && <ChartCard title="Distribución de inversión" subtitle="Participación por plataforma" allowLogScale={false} expandable={false}>
          <ul className="dashboard-investment-bars">
            {investmentData.map(({ name, value }) => {
              const share = value / distributedInvestment
              return <li key={name}>
                <div className="dashboard-investment-label"><span>{name}</span><strong>{formatCurrency(value)}</strong>
                  <span>{share.toLocaleString('es-MX', { style: 'percent', maximumFractionDigits: 1 })}</span></div>
                <div className="dashboard-investment-track" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></div>
              </li>
            })}
          </ul>
        </ChartCard>}
        {sentiment && [sentiment.positivo_pct,sentiment.neutro_pct,sentiment.negativo_pct].every(hasMetric) && (
          <ChartCard title="Sentiment de marca" subtitle="Percepción del público" allowLogScale={false} expandable={false}>
            <SentimentGauge size="sm" positivo={sentiment.positivo_pct} neutro={sentiment.neutro_pct} negativo={sentiment.negativo_pct} />
          </ChartCard>
        )}
      </div>
      <AccountHistoricalCarousel historical={historical} campanas={allCampanas} selectedMonth={selectedMonth} theme={theme} />
    </div>
  )
}
