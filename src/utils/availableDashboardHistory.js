import {hasComparableMonths,hasMetric} from './metricAvailability.js'
import {getSocialMetricConfig} from './historicalAnalytics'
import {buildPaidMediaKPICatalog} from './paidMediaAnalytics'

export function hasPlatformHistory(rows, campaigns, platform, month) {
  if (!month) return false
  const keys = getSocialMetricConfig(platform).map(metric => metric.key)
  if (hasComparableMonths(rows, keys, month)) return true
  return buildPaidMediaKPICatalog(campaigns, platform, rows, month).kpis.some(
    kpi => Object.values(kpi.series).filter(hasMetric).length >= 2
  )
}
