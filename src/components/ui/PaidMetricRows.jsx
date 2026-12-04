import {metricDelta,metricTone,deltaText} from '../../utils/paidMetricComparisons.js'

function HistoryChange({value,reference,kind,label}) {
  const delta=metricDelta(value,reference)
  if(delta==null)return null
  return <p className="paid-kpi-history"><span>{label}</span><b className={`paid-tone-${metricTone(delta,kind,true)}`}><span aria-hidden="true">{delta>0?'↑ ':delta<0?'↓ ':''}</span>{deltaText(delta)}</b></p>
}
export function PaidMetricRow({label,value,target,referenceLabel,comparisonLabel,kind='higher',format,previous,year}) {
  const delta=metricDelta(value,target)
  return <div className="paid-kpi-row">
    <dt>{label}</dt><dd><div className="paid-kpi-hero"><strong className="paid-kpi-value">{format(value)}</strong>{delta!=null&&<div className={`paid-kpi-comparison paid-tone-${metricTone(delta,kind)}`}><b>{deltaText(delta)}</b><span>{comparisonLabel}</span></div>}</div>
    {referenceLabel&&<p className="paid-kpi-reference">{referenceLabel} <strong>{format(target)}</strong></p>}
    <HistoryChange value={value} reference={previous} kind={kind} label={kind==='budget'?'vs inversión del mes anterior':'vs mes anterior'}/>
    <HistoryChange value={value} reference={year} kind={kind} label={kind==='budget'?'vs inversión del mismo mes del año anterior':'vs mismo mes del año anterior'}/>
    </dd>
  </div>
}
