const isCount = value => Number.isFinite(value) && value >= 0
const countMetrics = new Set([
  'alcance', 'impresiones', 'interacciones', 'nuevos_seguidores', 'publicaciones',
  'views', 'reproducciones_completas', 'visitas_perfil',
])
const rateMetrics = new Set(['engagement_rate', 'vtr'])
const platforms = [
  ['facebook', 'Facebook'],
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
]

function paidValue(paid, metric) {
  return metric === 'nuevos_seguidores'
    ? paid?.nuevos_seguidores ?? paid?.seguidores_pagados
    : paid?.[metric]
}

export function contribution(value, total) {
  if (!isCount(value) || !isCount(total) || value > total) return null
  return { value, percent: total > 0 ? value / total * 100 : null }
}

export function socialAttribution(paid, total, metric) {
  if (!total?.mes || paid?.mes !== total.mes) return null
  const value = paidValue(paid, metric)
  if (rateMetrics.has(metric)) {
    if (!isCount(value) || !isCount(total[metric])) return null
    return { value: value * 100, rate: true }
  }
  return countMetrics.has(metric) ? contribution(value, total[metric]) : null
}

export function accountAttribution(data, metric, total) {
  if (!countMetrics.has(metric)) return null
  const reported = platforms.filter(([key]) => isCount(data[key]?.[metric]))
  const matches = reported.flatMap(([key, name]) => {
    const match = socialAttribution(data[`${key}Paid`], data[key], metric)
    return match ? [{ value: match.value, name }] : []
  })
  if (!matches.length) return null
  const subtotal = contribution(matches.reduce((sum, match) => sum + match.value, 0), total)
  return subtotal && {
    ...subtotal,
    coverage: matches.length < reported.length ? matches.map(match => match.name).join(', ') : null,
  }
}
