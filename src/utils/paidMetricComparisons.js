import {paidTotals,paidType,paidPlace} from './paidMediaHierarchy.js'

export function metricDelta(actual,reference) {
  if(!Number.isFinite(actual)||!Number.isFinite(reference))return null
  if(reference===0)return actual===0?0:null
  if(reference<0)return null
  const delta=(actual/reference-1)*100
  return Math.abs(delta)<1e-9?0:delta
}
export function metricTone(delta,kind='higher',historical=false) {
  if(delta==null||delta===0||kind==='neutral'||(historical&&kind==='budget'))return 'neutral'
  const magnitude=Math.abs(delta)
  if(kind==='budget')return magnitude<=5?'yellow':magnitude<=15?'orange':'red'
  if(kind==='lower')return delta>0?(magnitude<=5?'yellow':magnitude<=15?'orange':'red'):(magnitude<=5?'yellow':magnitude<=15?'lime':'green')
  return delta<0?(magnitude<=5?'orange':'red'):(magnitude<=5?'lime':'green')
}
export function deltaText(delta) {
  if(delta==null)return '—'
  const sign=delta>0?'+':delta<0?'−':''
  return `${sign}${delta!==0&&Math.abs(delta)<.01?'<0.01':Math.abs(delta).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2})}%`
}
export function previousScope(previous,primary,secondary) {
  if(!previous)return undefined
  if(!primary)return previous
  const campaigns=previous.campaigns.filter(row=>[primary,secondary].filter(Boolean).every(node=>(node.dimension==='type'?paidType(row):paidPlace(row)).key===node.key))
  return campaigns.length?paidTotals(campaigns,[],previous.label):undefined
}
