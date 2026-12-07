// Only compare like-for-like additive counts in the selected month.
// Missing, inconsistent and non-comparable metrics never become zero.
const valid = v => typeof v === 'number' && Number.isFinite(v) && v >= 0
export function contribution(value, total) {
  if (!valid(value) || !valid(total) || total <= 0 || value > total) return null
  return {value, percent: value / total * 100}
}
export function socialAttribution(rows, data, platform, metric) {
  const matches = (rows || []).filter(row => row.mes === data?.mes)
  if (matches.length !== 1 || !data) return null
  const paid = matches[0]
  // Page likes are not Facebook follows. Ad counts are not publication counts.
  // Gross social interactions are supplied explicitly by the Paid sheets.
  const fields = {alcance:'alcance', impresiones:'impresiones', interacciones:'interacciones',
    ...(platform === 'instagram' ? {nuevos_seguidores:'seguidores_pagados'} : {})}
  const field = fields[metric]
  return field ? contribution(paid[field], data[metric]) : null
}
export function tiktokAttribution(campaigns, data, metric) {
  if (!data || !['views','reproducciones_completas','interacciones'].includes(metric)) return null
  const rows = (campaigns || []).filter(row => row.mes === data.mes && (row._platform || row.plataforma) === 'tiktok')
  if (!rows.length || rows.some(row => !valid(row[metric]))) return null
  // Do not substitute objective results for an explicitly missing metric.
  return contribution(rows.reduce((sum,row) => sum + row[metric],0),data[metric])
}
