import {getCampaignPlatform, normalizeMetricKey, tipoCampanaToBucket} from './campaigns.js'
import {safeNumber} from './format.js'

const clean = value => normalizeMetricKey(value).replace(/\s+/g, ' ')
export function paidObjectiveKey(row) {
  const value = clean(row._objective || row.objetivo_detectado || row.objetivo || row.metrica || 'Sin objetivo')
  return ({interacciones:'interaccion', reach:'alcance', thruplays:'thruplay', 'vistas al perfil':'visitas al perfil'})[value] || value
}
export function paidType(row) {
  const label = String(row.tipo_campana || row._tipoCampana || '').trim()
  return label ? {key:tipoCampanaToBucket(label), label} : {key:'__missing_type__', label:'Sin tipo de campaña'}
}
export function paidPlace(row) {
  const label = String(row.plaza || '').trim()
  if (!label) return {key:'__missing_place__', label:'Sin plaza especificada'}
  if (['audiencia conjunta','sin division por plazas','sin desglose por plaza','general','nacional'].includes(clean(label))) {
    return {key:'__joint__', label:'Audiencia conjunta'}
  }
  return {key:clean(label), label}
}
const present = value => value !== undefined && value !== null && String(value).trim() !== ''
const sum = (rows, field) => rows.reduce((total, row) => total + safeNumber(row[field]), 0)
export const costMultiplier = objective => clean(objective).includes('alcance') || clean(objective).includes('reach') ? 1000 : 1
export const paidCostLabel = objective => costMultiplier(objective) === 1000 ? 'Costo por mil alcanzados' : 'Costo por resultado'

// All calculations receive already normalized rows. Missing actuals/targets stay
// null; a reported numeric zero remains zero. Ratios use aggregate denominators.
export function paidTotals(campaigns = [], projections = [], objective = '') {
  const hasResult = campaigns.some(row => present(row.resultado))
  const hasSpend = campaigns.some(row => present(row.inversion))
  const hasTarget = projections.some(row => present(row.proyeccion ?? row.meta))
  const hasBudget = projections.some(row => present(row.presupuesto))
  const result = hasResult ? sum(campaigns, 'resultado') : null
  const spend = hasSpend ? sum(campaigns, 'inversion') : null
  const target = hasTarget ? projections.reduce((total,row)=>total+safeNumber(row.proyeccion ?? row.meta),0) : null
  const budget = hasBudget ? sum(projections, 'presupuesto') : null
  const multiplier = costMultiplier(objective)
  const hasImpressions = campaigns.length > 0 && campaigns.every(row=>present(row.impresiones))
  const impressions = hasImpressions ? sum(campaigns,'impresiones') : null
  const hasSheetCost = projections.length>0 && projections.every(row=>present(row.cpr_meta)) && target>0
  const targetCost = hasSheetCost
    ? projections.reduce((total,row)=>total+safeNumber(row.cpr_meta)*safeNumber(row.proyeccion ?? row.meta),0)/target
    : budget != null && target>0 ? budget/target*multiplier : null
  const rates=projections.filter(row=>present(row.rtr))
  const completeRates=rates.length>0&&rates.length===projections.length
  const targetImpressions=completeRates&&rates.every(row=>present(row.impresiones))?sum(rates,'impresiones'):0
  const targetRate=completeRates ? targetImpressions>0
    ? rates.reduce((total,row)=>total+safeNumber(row.rtr)*safeNumber(row.impresiones),0)/targetImpressions
    : rates.every(row=>safeNumber(row.rtr)===safeNumber(rates[0].rtr))?safeNumber(rates[0].rtr):null : null
  return {
    result, spend, target, budget,
    fulfillment: result != null && target > 0 ? result / target * 100 : null,
    budgetUse: spend != null && budget > 0 ? spend / budget * 100 : null,
    cost: spend != null && result > 0 ? spend / result * multiplier : null,
    targetCost, targetCostSource:hasSheetCost?'sheet':'calculated',targetRate,
    rate: result != null && impressions > 0 ? result / impressions * 100 : null,
    frequency: multiplier === 1000 && result > 0 && impressions != null ? impressions / result : null,
    campaigns, projections,
  }
}

export function paidMembers(campaigns, projections, dimension) {
  const identity = dimension === 'type' ? paidType : paidPlace
  const entries = new Map()
  for (const row of [...campaigns,...projections]) {
    const item = identity(row)
    if (!entries.has(item.key)) entries.set(item.key,item)
  }
  return [...entries.values()].sort((a,b)=>a.label.localeCompare(b.label,'es'))
}

export function buildPaidMediaModel({campaigns = [], projections = [], platform, month}) {
  // Refuse to combine months when the caller has no selected period.
  const matches = row => Boolean(month) && getCampaignPlatform(row) === platform && row.mes === month
  const actuals = campaigns.filter(matches)
  const goals = projections.filter(matches)
  const objectives = new Map()
  for (const row of [...actuals,...goals]) {
    const key = paidObjectiveKey(row)
    if (!objectives.has(key)) objectives.set(key, {key,label:row._objective || row.objetivo || row.metrica || 'Sin objetivo'})
  }
  return {
    ...paidTotals(actuals,goals),
    objectives:[...objectives.values()].map(objective=>{
      const campaigns = actuals.filter(row=>paidObjectiveKey(row)===objective.key)
      const projections = goals.filter(row=>paidObjectiveKey(row)===objective.key)
      return {...objective,...paidTotals(campaigns,projections,objective.label),
        types:paidMembers(campaigns,projections,'type'),places:paidMembers(campaigns,projections,'place')}
    }),
  }
}

// Skip unary dimensions at every branch, including mixed strategies where a
// joint-audience effort coexists with a campaign split into multiple plazas.
export function buildPaidBreakdown(objective, mode = 'type') {
  const order = mode === 'place' ? ['place','type'] : ['type','place']
  function branch(campaigns, projections, dimensions) {
    const dimension = dimensions.find(dim=>paidMembers(campaigns,projections,dim).length>1)
    if (!dimension) return []
    const identity = dimension === 'type' ? paidType : paidPlace
    const remaining = dimensions.filter(dim=>dim!==dimension)
    return paidMembers(campaigns,projections,dimension).map(item=>{
      const actuals = campaigns.filter(row=>identity(row).key===item.key)
      const goals = projections.filter(row=>identity(row).key===item.key)
      const context = remaining.flatMap(dim=>{
        const members = paidMembers(actuals,goals,dim)
        return members.length===1 ? [members[0].label] : []
      })
      return {...item,dimension,context,...paidTotals(actuals,goals,objective.label),children:branch(actuals,goals,remaining)}
    })
  }
  return branch(objective.campaigns,objective.projections,order)
}
