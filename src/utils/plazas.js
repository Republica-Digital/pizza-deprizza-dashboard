import {buildCampaignPerformance,normalizeMetricKey} from './campaigns.js'
import {safeNumber} from './format.js'
export const ALL_PLAZAS='__all__'
export const plazaKey=value=>normalizeMetricKey(value)||'__unassigned__'
export function filterPlaza(rows=[],selected=ALL_PLAZAS){return selected===ALL_PLAZAS?rows:rows.filter(row=>plazaKey(row.plaza)===selected)}
export function availablePlazas(...lists){
 const options=new Map()
 for(const row of lists.flat()){const key=plazaKey(row.plaza);if(!options.has(key))options.set(key,{key,label:String(row.plaza||'Sin plaza').trim()})}
 return [...options.values()].sort((a,b)=>a.label.localeCompare(b.label,'es'))
}
export function plazaSummary(campaigns,projections,platform,selected=ALL_PLAZAS){
 const rows=filterPlaza(campaigns,selected),targets=filterPlaza(projections,selected)
 const performance=buildCampaignPerformance(rows,platform),objectives=new Map()
 for(const target of targets){const key=normalizeMetricKey(target.objetivo||target.metrica);const old=objectives.get(key)||{key,label:target.objetivo||target.metrica,target:0};old.target+=safeNumber(target.proyeccion??target.meta);objectives.set(key,old)}
 for(const [key,actual] of Object.entries(performance))if(!objectives.has(key))objectives.set(key,{key,label:actual.objetivo,target:null})
 return {campaigns:rows,projections:targets,spend:rows.reduce((sum,row)=>sum+safeNumber(row.inversion),0),budget:targets.reduce((sum,row)=>sum+safeNumber(row.presupuesto),0),objectives:[...objectives.values()].map(row=>({...row,actual:performance[row.key]?.resultado??0,spend:performance[row.key]?.inversion??0}))}
}
