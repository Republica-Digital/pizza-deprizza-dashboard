import {useMemo,useState} from 'react'
import {BarChart,Bar,Cell,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer} from 'recharts'
import {paidChartSeries} from '../../utils/paidMediaChart.js'
import {paidCostLabel} from '../../utils/paidMediaHierarchy.js'
import {formatNumber} from '../../utils/format.js'
import {paidCategoryLines,paidChartPageSize} from '../../utils/paidChartLayout.js'

export function PaidCategoryTick({x,y,payload,maxChars,fontSize}) {
  const lines=paidCategoryLines(payload?.value,maxChars)
  return <g transform={`translate(${x},${y})`}><title>{payload?.value}</title><text textAnchor="middle" fill="var(--dashboard-fg)" fontSize={lines.some(line=>line.length>maxChars)?13:fontSize}>{lines.map((line,index)=><tspan key={index} x={0} dy={18}>{line}</tspan>)}</text></g>
}
export function paidChartValue(value,metric) {
  if(value==null)return 'Sin dato'
  if(metric==='fulfillment')return `${value.toLocaleString('es-MX',{maximumFractionDigits:1})}%`
  if(metric==='cost'||metric==='spend')return value.toLocaleString('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:2,maximumFractionDigits:metric==='cost'?(value>0&&value<.01?6:4):2})
  return value.toLocaleString('es-MX',{maximumFractionDigits:0})
}
function ComparisonTooltip({active,payload,label,metric}) {
  if(!active||!payload?.length)return null
  return <div className="paid-chart-tooltip"><strong>{label}</strong>{payload.map(item=><p key={item.dataKey}><span>{item.name}</span><b>{paidChartValue(item.value,metric)}</b></p>)}</div>
}
export function PaidComparisonChart({nodes,selectedKey,onSelect,metric,onMetricChange,objective,scope,controlId}) {
  const series=useMemo(()=>paidChartSeries(nodes,metric),[nodes,metric])
  const [chartWidth,setChartWidth]=useState(0)
  const pageSize=paidChartPageSize(chartWidth)
  const selectionPage=Math.max(0,Math.floor(series.rows.findIndex(row=>row.key===selectedKey)/pageSize))
  const [paging,setPaging]=useState({selection:selectedKey,page:selectionPage,size:pageSize})
  const pageCount=Math.max(1,Math.ceil(series.rows.length/pageSize))
  const page=Math.min(pageCount-1,paging.selection===selectedKey&&paging.size===pageSize?paging.page:selectionPage)
  const rows=series.rows.slice(page*pageSize,(page+1)*pageSize)
  const fontSize=chartWidth&&chartWidth<620?13:14
  const maxChars=Math.max(5,Math.min(24,Math.floor(((chartWidth||650)-72)/Math.max(1,rows.length)/(fontSize*.56))))
  const axisHeight=Math.max(64,...rows.map(row=>paidCategoryLines(row.label,maxChars).length*18+18))
  const options=[['result','Resultados'],['spend','Inversión'],['fulfillment','Cumplimiento'],['cost',paidCostLabel(objective)]]
  const title=`Comparativo por ${nodes[0]?.dimension==='type'?'tipo de campaña':'plaza'}`
  const actualLabel=options.find(([key])=>key===metric)?.[1]||'Resultados'
  const goalLabel=metric==='spend'?'Presupuesto':'Proyección'
  const selectBar=data=>{const row=data?.payload||data;if(row?.key)onSelect(row.key)}
  return <section className="paid-comparison" aria-label={title} data-insight-anchor={`paid-comparison-${controlId}`}>
    <header className="paid-chart-header"><div><h4>{title}</h4><p className="paid-muted">{scope} · {objective}</p></div><label htmlFor={controlId}>Métrica<select id={controlId} value={metric} onChange={event=>onMetricChange(event.target.value)}>{options.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></header>
    <div className="paid-chart-legend"><span><i/>{actualLabel}</span>{series.showGoal&&<span><i className="paid-goal-swatch"/>{goalLabel}</span>}</div>
    {series.hasData ? <div className="paid-chart-canvas" style={{minHeight: `calc(${axisHeight}px + clamp(190px, 25vw, 285px))`}} role="img" aria-label={`${title}. ${actualLabel}. ${rows.map(row=>`${row.key===selectedKey?'Selección: ':''}${row.label}: ${paidChartValue(row.value,metric)}${series.showGoal?`, ${goalLabel}: ${paidChartValue(row.goal,metric)}`:''}`).join('; ')}`}>
      <ResponsiveContainer width="100%" height="100%" onResize={width=>setChartWidth(Math.round(width))}>
        <BarChart data={rows} layout="horizontal" margin={{top:16,right:12,bottom:8,left:0}} barCategoryGap="24%" barGap={4} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="var(--dashboard-grid)"/>
          <YAxis type="number" width={62} domain={[0,series.max*1.08]} tick={{fill:'var(--dashboard-muted)',fontSize:12}} tickLine={false} axisLine={false} tickFormatter={value=>metric==='fulfillment'?`${formatNumber(value)}%`:metric==='cost'?`$${Number(value).toLocaleString('es-MX',{maximumFractionDigits:series.max<.01?6:3})}`:metric==='spend'?`$${formatNumber(value)}`:formatNumber(value)}/>
          <XAxis type="category" dataKey="label" height={axisHeight} tick={<PaidCategoryTick maxChars={maxChars} fontSize={fontSize}/>} interval={0} tickLine={false} axisLine={false}/>
          <Tooltip cursor={{fill:'var(--dashboard-subtle)'}} content={<ComparisonTooltip metric={metric}/>}/>
          <Bar name={actualLabel} dataKey="value" fill="var(--dashboard-series-accent)" maxBarSize={28} radius={[4,4,0,0]} isAnimationActive={false} onClick={selectBar}>{rows.map(row=><Cell key={row.key} fill={row.key===selectedKey?'var(--dashboard-series-accent)':'var(--dashboard-series-secondary)'} cursor="pointer"/>)}</Bar>
          {series.showGoal&&<Bar name={goalLabel} dataKey="goal" fill="var(--dashboard-neutral-bar)" maxBarSize={28} radius={[4,4,0,0]} isAnimationActive={false} onClick={selectBar}>{rows.map(row=><Cell key={row.key} fill={row.key===selectedKey?'#a79a8d':'var(--dashboard-neutral-bar)'} cursor="pointer"/>)}</Bar>}
        </BarChart>
      </ResponsiveContainer>
    </div>:<p className="paid-chart-empty" role="status">Sin datos de {actualLabel.toLowerCase()} para este comparativo.</p>}
    {pageCount>1&&<nav className="paid-chart-pagination" aria-label="Más categorías del comparativo"><button type="button" disabled={page===0} onClick={()=>setPaging({selection:selectedKey,page:page-1,size:pageSize})}>Anterior</button><span>{page+1} de {pageCount}</span><button type="button" disabled={page===pageCount-1} onClick={()=>setPaging({selection:selectedKey,page:page+1,size:pageSize})}>Siguiente</button></nav>}
  </section>
}
