import {useMemo,useState} from 'react'
import {BarChart,Bar,Cell,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer} from 'recharts'
import {paidChartSeries} from '../../utils/paidMediaChart.js'
import {paidCostLabel} from '../../utils/paidMediaHierarchy.js'
import {formatNumber} from '../../utils/format.js'

const PAGE_SIZE=10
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
  const selectionPage=Math.max(0,Math.floor(series.rows.findIndex(row=>row.key===selectedKey)/PAGE_SIZE))
  const [paging,setPaging]=useState({selection:selectedKey,page:selectionPage})
  const pageCount=Math.max(1,Math.ceil(series.rows.length/PAGE_SIZE))
  const page=Math.min(pageCount-1,paging.selection===selectedKey?paging.page:selectionPage)
  const rows=series.rows.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)
  const options=[['result','Resultados'],['spend','Inversión'],['fulfillment','Cumplimiento'],['cost',paidCostLabel(objective)]]
  const title=`Comparativo por ${nodes[0]?.dimension==='type'?'tipo de campaña':'plaza'}`
  const actualLabel=options.find(([key])=>key===metric)?.[1]||'Resultados'
  const goalLabel=metric==='spend'?'Presupuesto':'Proyección'
  const selectBar=data=>{const row=data?.payload||data;if(row?.key)onSelect(row.key)}
  const short=value=>String(value).length>19?`${String(value).slice(0,18)}…`:value
  return <section className="paid-comparison" aria-label={title} data-insight-anchor={`paid-comparison-${controlId}`}>
    <header className="paid-chart-header"><div><h4>{title}</h4><p className="paid-muted">{scope} · {objective}</p></div><label htmlFor={controlId}>Métrica<select id={controlId} value={metric} onChange={event=>onMetricChange(event.target.value)}>{options.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label></header>
    <div className="paid-chart-legend"><span><i/>{actualLabel}</span>{series.showGoal&&<span><i className="paid-goal-swatch"/>{goalLabel}</span>}</div>
    {series.hasData ? <div className="paid-chart-canvas" role="img" aria-label={`${title}. ${actualLabel}. ${rows.map(row=>`${row.key===selectedKey?'Selección: ':''}${row.label}: ${paidChartValue(row.value,metric)}${series.showGoal?`, ${goalLabel}: ${paidChartValue(row.goal,metric)}`:''}`).join('; ')}`}>
      <ResponsiveContainer width="100%" height={Math.max(280,rows.length*31+50)}>
        <BarChart data={rows} layout="vertical" margin={{top:5,right:18,bottom:5,left:0}} barCategoryGap="22%" accessibilityLayer>
          <CartesianGrid horizontal={false} stroke="#ffffff10"/>
          <XAxis type="number" domain={[0,series.max*1.08]} tick={{fill:'#bcb5af',fontSize:11}} tickLine={false} axisLine={false} minTickGap={24} tickFormatter={value=>metric==='fulfillment'?`${formatNumber(value)}%`:metric==='cost'?`$${Number(value).toLocaleString('es-MX',{maximumFractionDigits:series.max<.01?6:3})}`:metric==='spend'?`$${formatNumber(value)}`:formatNumber(value)}/>
          <YAxis type="category" dataKey="label" width={118} tickFormatter={short} tick={{fill:'#ded8d2',fontSize:11}} interval={0} tickLine={false} axisLine={false}/>
          <Tooltip cursor={{fill:'#ffffff05'}} content={<ComparisonTooltip metric={metric}/>}/>
          <Bar name={actualLabel} dataKey="value" fill="#f48416" maxBarSize={18} radius={[0,3,3,0]} isAnimationActive={false} onClick={selectBar}>{rows.map(row=><Cell key={row.key} fill={row.key===selectedKey?'#f48416':'#bc671b'} cursor="pointer"/>)}</Bar>
          {series.showGoal&&<Bar name={goalLabel} dataKey="goal" fill="#6e655e" maxBarSize={18} radius={[0,3,3,0]} isAnimationActive={false} onClick={selectBar}>{rows.map(row=><Cell key={row.key} fill={row.key===selectedKey?'#a79a8d':'#6e655e'} cursor="pointer"/>)}</Bar>}
        </BarChart>
      </ResponsiveContainer>
    </div>:<p className="paid-chart-empty" role="status">Sin datos de {actualLabel.toLowerCase()} para este comparativo.</p>}
    {pageCount>1&&<nav className="paid-chart-pagination" aria-label="Más categorías del comparativo"><button type="button" disabled={page===0} onClick={()=>setPaging({selection:selectedKey,page:page-1})}>Anterior</button><span>{page+1} de {pageCount}</span><button type="button" disabled={page===pageCount-1} onClick={()=>setPaging({selection:selectedKey,page:page+1})}>Siguiente</button></nav>}
  </section>
}
