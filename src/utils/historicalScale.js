import { hasMetric } from './metricAvailability.js'

export function historicalScale(data, lines, scale, percentKeys) {
  const logarithmic = scale === 'log'
  const hiddenInLog = logarithmic && data.some(row =>
    lines.some(({ key }) => hasMetric(row[key]) && Number(row[key]) <= 0))
  const chartData = logarithmic ? data.map(row => {
    const next = { ...row }
    for (const { key } of lines) {
      if (!hasMetric(row[key]) || Number(row[key]) <= 0) next[key] = null
    }
    return next
  }) : data

  const groups = new Map()
  const axisFor = new Map()
  for (const line of lines) {
    const unit = percentKeys.includes(line.key) ? 'percent' : line.format || 'number'
    const id = scale === 'detail' ? `series-${line.key}` : `unit-${unit}`
    if (!groups.has(id)) groups.set(id, { id, unit, keys: [] })
    groups.get(id).keys.push(line.key)
    axisFor.set(line.key, id)
  }

  const axes = [...groups.values()].map(axis => {
    const values = chartData.flatMap(row => axis.keys.map(key => row[key]).filter(hasMetric).map(Number))
    if (!values.length) return { ...axis, domain: logarithmic ? [1, 10] : [0, 1], digits: 2 }
    const min = Math.min(...values)
    const max = Math.max(...values)
    const span = max - min || Math.abs(max) * .025 || 1
    const domain = logarithmic ? [min / 1.18, max * 1.25]
      : scale === 'detail' ? [min - span * .15, max + span * .2]
      : [Math.min(0, min < 0 ? min - span * .1 : min), Math.max(0, max + span * .15)]
    const digits = Math.min(8, Math.max(0, 1 - Math.floor(Math.log10((domain[1] - domain[0]) / 5))))
    return { ...axis, domain, digits }
  })
  return { chartData, axes, axisFor, hiddenInLog }
}
