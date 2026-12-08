import {hasMetric} from './metricAvailability.js'
import { safeNumber } from './format.js'
import { getCampaignPlatform, normalizeMetricKey } from './campaigns.js'

const cleanKey = (value) => normalizeMetricKey(value || '').replace(/\s+/g, ' ').trim()

export const SOCIAL_HISTORY_METRICS = {
  facebook: [
    { key: 'seguidores', label: 'Seguidores', color: '#60a5fa', icon: 'users', format: 'number' },
    { key: 'alcance', label: 'Alcance', color: '#22d3ee', icon: 'eye', format: 'number' },
    { key: 'interacciones', label: 'Interacciones', color: '#ec4899', icon: 'heart', format: 'number' },
    { key: 'engagement_rate', label: 'Engagement Rate', color: '#22c55e', icon: 'activity', format: 'percent' },
  ],
  instagram: [
    { key: 'seguidores', label: 'Seguidores', color: '#fb923c', icon: 'users', format: 'number' },
    { key: 'alcance', label: 'Alcance', color: '#22d3ee', icon: 'eye', format: 'number' },
    { key: 'interacciones', label: 'Interacciones', color: '#ec4899', icon: 'heart', format: 'number' },
    { key: 'engagement_rate', label: 'Engagement Rate', color: '#22c55e', icon: 'activity', format: 'percent' },
  ],
  tiktok: [
    { key: 'seguidores', label: 'Seguidores', color: '#a855f7', icon: 'users', format: 'number' },
    { key: 'views', label: 'Views', color: '#f97316', icon: 'eye', format: 'number' },
    { key: 'interacciones', label: 'Interacciones', color: '#f43f5e', icon: 'heart', format: 'number' },
    { key: 'engagement_rate', label: 'Engagement Rate', color: '#22c55e', icon: 'activity', format: 'percent' },
  ],
}

export function getSocialMetricConfig(platform) {
  return SOCIAL_HISTORY_METRICS[platform] || SOCIAL_HISTORY_METRICS.facebook
}

function aggregatePlatformRows(rows = []) {
  const byMonth = new Map()
  for (const row of rows) {
    if (!row?.mes) continue
    if (!byMonth.has(row.mes)) byMonth.set(row.mes, [])
    byMonth.get(row.mes).push(row)
  }

  return [...byMonth.entries()].map(([mes, monthRows]) => {
    // Monthly sheets normally contain one row. When daily data exists, use the
    // last row for stock metrics (followers) and sums for flow metrics.
    const sorted = [...monthRows].sort((a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')))
    const last = sorted[sorted.length - 1] || {}
    const sum = key => monthRows.some(row=>hasMetric(row[key]))
      ? monthRows.reduce((total,row)=>total+safeNumber(row[key]),0) : null
    const finalFollowers = [...sorted].reverse().find(row=>hasMetric(row.seguidores))?.seguidores ?? null
    const finalReach = sum('alcance')
    const finalViews = sum('views')
    const finalInteractions = sum('interacciones')
    const publicaciones = sum('publicaciones')
    const base = finalReach || finalViews
    const engagementRate = hasMetric(last.engagement_rate) ? Number(last.engagement_rate)*100
      : base>0 && finalInteractions!=null ? finalInteractions/base*100 : null

    return {
      mes,
      seguidores: finalFollowers,
      alcance: finalReach,
      views: finalViews,
      nuevos_seguidores: sum('nuevos_seguidores'),
      interacciones: finalInteractions,
      engagement_rate: engagementRate,
      publicaciones,
    }
  }).sort((a, b) => a.mes.localeCompare(b.mes))
}

export function buildPlatformHistory(rows = [], platform, maxMonths = 12, endMonth = null) {
  const normalized = aggregatePlatformRows(rows)
  const filtered = normalized.filter(r => !endMonth || r.mes <= endMonth)
  return filtered.slice(-maxMonths)
}

export function buildAccountHistory({ facebook = [], instagram = [], tiktok = [] }, maxMonths = 12, endMonth = null) {
  const maps = {
    facebook: new Map(aggregatePlatformRows(facebook).map(r => [r.mes, r])),
    instagram: new Map(aggregatePlatformRows(instagram).map(r => [r.mes, r])),
    tiktok: new Map(aggregatePlatformRows(tiktok).map(r => [r.mes, r])),
  }
  const months = [...new Set([
    ...maps.facebook.keys(),
    ...maps.instagram.keys(),
    ...maps.tiktok.keys(),
  ])].sort().filter(m => !endMonth || m <= endMonth)

  const rows = months.map(mes => {
    const fb = maps.facebook.get(mes) || {}
    const ig = maps.instagram.get(mes) || {}
    const tt = maps.tiktok.get(mes) || {}
    const sumAvailable = values => values.some(hasMetric) ? values.reduce((sum,value)=>sum+safeNumber(value),0) : null
    const seguidores = sumAvailable([fb.seguidores,ig.seguidores,tt.seguidores])
    const networks = [fb, ig, tt]
    const alcance = sumAvailable(networks.map(row => row.alcance))
    const views = sumAvailable(networks.map(row => row.views))
    const nuevos_seguidores = sumAvailable(networks.map(row => row.nuevos_seguidores))
    const interacciones = sumAvailable([fb.interacciones,ig.interacciones,tt.interacciones])
    const comparableReach = networks.filter(row => row.alcance > 0 && hasMetric(row.interacciones))
    const engagementRate = comparableReach.length
      ? sumAvailable(comparableReach.map(row => row.interacciones)) / sumAvailable(comparableReach.map(row => row.alcance)) * 100
      : null
    return { mes, seguidores, alcance, views, nuevos_seguidores, interacciones, engagement_rate: engagementRate }
  })

  return rows.slice(-maxMonths)
}

export function metricValue(row, key) {
  return safeNumber(row?.[key])
}

export function buildMetricSeries(rows = [], key, label = key) {
  return rows.map(row => ({ mes: row.mes, [label]: metricValue(row, key) }))
}

export function formatHistoricalValue(value, format = 'number') {
  const n = safeNumber(value)
  if (format === 'percent') return `${n.toFixed(2)}%`
  return new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

export function getMetricHighlights(rows = [], key, currentMonth = null, better = 'higher') {
  const usable = rows.filter(r => Number.isFinite(Number(r?.[key])) && safeNumber(r[key]) > 0)
  if (!usable.length) return null

  const isLowerBetter = better === 'lower'
  const current = currentMonth ? usable.find(r => r.mes === currentMonth) : usable[usable.length - 1]
  const best = usable.reduce((winner, row) => {
    const rowValue = safeNumber(row[key])
    const winnerValue = safeNumber(winner[key])
    return (isLowerBetter ? rowValue < winnerValue : rowValue > winnerValue) ? row : winner
  }, usable[0])
  const prior = current ? usable.filter(r => r.mes !== current.mes) : []
  const avg = prior.length ? prior.reduce((sum, r) => sum + safeNumber(r[key]), 0) / prior.length : 0
  const vsAverage = avg > 0 ? ((safeNumber(current?.[key]) / avg) - 1) * 100 : null
  const rank = current ? [...usable].sort((a, b) => isLowerBetter ? safeNumber(a[key]) - safeNumber(b[key]) : safeNumber(b[key]) - safeNumber(a[key])).findIndex(r => r.mes === current.mes) + 1 : null

  return {
    bestMonth: best.mes,
    bestValue: safeNumber(best[key]),
    currentMonth: current?.mes || null,
    currentValue: safeNumber(current?.[key]),
    averagePrevious: avg,
    vsAverage,
    rank,
    totalMonths: usable.length,
    isBestCurrent: Boolean(current && current.mes === best.mes),
  }
}

export function enrichCampaignRows(campanas = [], platform) {
  return campanas.filter(c => getCampaignPlatform(c) === platform)
}

export function campaignMetricKey(row) {
  return cleanKey(row?.objetivo_detectado || row?.objetivo || row?._objective || row?.metrica || 'resultado') || 'resultado'
}

export function campaignMetricLabel(row) {
  return row?.objetivo_detectado || row?.objetivo || row?._objective || row?.metrica || 'Resultado'
}

export function buildPaidMediaHistory(campanas = [], platform, maxMonths = 12, endMonth = null) {
  const rows = enrichCampaignRows(campanas, platform)
    .filter(c => c.mes && (!endMonth || c.mes <= endMonth))

  const metricMap = new Map()
  for (const row of rows) {
    const key = campaignMetricKey(row)
    if (!metricMap.has(key)) metricMap.set(key, { key, label: campaignMetricLabel(row) })
  }

  const months = [...new Set(rows.map(r => r.mes))].sort().slice(-maxMonths)
  const byMetricMonth = {}
  for (const metric of metricMap.values()) {
    byMetricMonth[metric.key] = new Map()
  }

  for (const row of rows) {
    const key = campaignMetricKey(row)
    if (!byMetricMonth[key]) continue
    const month = byMetricMonth[key].get(row.mes) || { result: 0, spend: 0 }
    month.result += safeNumber(row.resultado)
    month.spend += safeNumber(row.inversion)
    byMetricMonth[key].set(row.mes, month)
  }

  const metrics = [...metricMap.values()].map((metric, idx) => ({
    ...metric,
    color: ['#22d3ee', '#ec4899', '#a78bfa', '#f59e0b', '#60a5fa', '#34d399', '#fb7185', '#c084fc'][idx % 8],
  }))

  const series = months.map(mes => {
    const row = { mes }
    for (const metric of metrics) {
      const value = byMetricMonth[metric.key]?.get(mes)
      row[`result_${metric.key}`] = value ? value.result : null
      row[`spend_${metric.key}`] = value ? value.spend : null
      row[`cpr_${metric.key}`] = value && value.result > 0
        ? (metric.label.toLowerCase().includes('alcance') || metric.label.toLowerCase().includes('reach')
          ? (value.spend / value.result) * 1000
          : value.spend / value.result)
        : null
    }
    const monthRows = rows.filter(r => r.mes === mes)
    row.spend_total = monthRows.length ? monthRows.reduce((sum, r) => sum + safeNumber(r.inversion), 0) : null
    row.result_total = monthRows.length ? monthRows.reduce((sum, r) => sum + safeNumber(r.resultado), 0) : null
    return row
  })

  return { months, metrics, series }
}
