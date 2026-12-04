export const hasMetric = value => value != null && String(value).trim() !== '' && Number.isFinite(Number(value))

export function hasComparableMonths(rows, keys, endMonth) {
  return keys.some(key => new Set(rows.filter(row => row.mes &&
    (!endMonth || row.mes <= endMonth) && hasMetric(row[key])).map(row => row.mes)).size >= 2)
}
