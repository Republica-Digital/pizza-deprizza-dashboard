import {useId, useMemo, useState} from 'react'
import {buildPaidMediaModel, buildPaidBreakdown, paidCostLabel} from '../../utils/paidMediaHierarchy.js'
import {formatNumber, prevMonth} from '../../utils/format.js'
import {PaidMetricRow} from './PaidMetricRows'
import {previousScope} from '../../utils/paidMetricComparisons.js'
import {PaidComparisonChart,paidChartValue} from './PaidComparisonChart'
import {paidNavigation} from '../../utils/paidMediaNavigation.js'
import {Pagination} from './Pagination'
import './PaidMediaExplorer.css'

const money = value => value == null ? '—' : paidChartValue(value,'spend')
const number = value => value == null ? '—' : formatNumber(value)
const percent = value => value == null ? '—' : `${value.toLocaleString('es-MX',{maximumFractionDigits:1})}%`
const decimal = value => value == null ? '—' : value.toLocaleString('es-MX',{maximumFractionDigits:2})
const count = value => value == null ? '—' : value.toLocaleString('es-MX',{maximumFractionDigits:0})

function Metrics({totals, objective, previous, year, omitFinance = false}) {
  const rateLabel=String(objective).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes('interac')?'ETR':'RTR'
  const cost=value=>value==null?'—':paidChartValue(value,'cost')
  const entries=[
    {key:'result',label:'Resultado',target:totals.target,referenceLabel:'Proyección',comparisonLabel:'vs proyección',format:count},
    ...(!omitFinance?[{key:'spend',label:'Inversión',target:totals.budget,referenceLabel:'Presupuesto',comparisonLabel:'vs presupuesto',kind:'budget',format:money}]:[]),
    {key:'cost',label:paidCostLabel(objective),target:totals.targetCost,referenceLabel:'CPR objetivo',comparisonLabel:'vs CPR objetivo',kind:'lower',format:cost},
  ]
  if(totals.rate!=null||totals.targetRate!=null)entries.push({key:'rate',label:rateLabel,target:totals.targetRate,referenceLabel:`${rateLabel} objetivo`,comparisonLabel:`vs ${rateLabel} objetivo`,format:percent})
  if(totals.frequency!=null)entries.push({key:'frequency',label:'Frecuencia',kind:'neutral',format:decimal})
  return <dl className="paid-kpi-rows">{entries.map(({key,...entry})=><PaidMetricRow key={key} {...entry} value={totals[key]} previous={previous?.[key]} year={year?.[key]}/>)}</dl>
}

function CampaignList({campaigns, objective}) {
  const [page, setPage] = useState(0)
  if (!campaigns.length) return <p className="paid-muted">Proyección registrada; sin resultados reportados para este esfuerzo.</p>
  const pageSize = 7
  const pageCount = Math.ceil(campaigns.length / pageSize)
  const visiblePage = Math.min(page, pageCount - 1)
  const first = visiblePage * pageSize
  return <details className="paid-campaign-list"><summary>Ver campañas incluidas ({campaigns.length})</summary>
    <div className="paid-table-wrap"><table><thead><tr><th>Campaña</th><th>Inversión</th><th>Resultado · {objective}</th></tr></thead><tbody>
      {campaigns.slice(first, first + pageSize).map((row,index)=><tr key={`${row.nombre_campana}-${first + index}`}><td>{row.nombre_campana || 'Sin nombre de campaña'}</td><td>{money(row.inversion)}</td><td>{number(row.resultado)}</td></tr>)}
    </tbody></table></div>
    <Pagination page={visiblePage} pageCount={pageCount} onChange={setPage} label="Páginas de campañas" />
  </details>
}

function BreakdownNavigator({nodes,objective,platform,metric,onMetricChange,previous,year,onlyObjective}) {
  const [selection,setSelection]=useState({primary:null,secondary:null})
  const controlId=useId()
  const view=paidNavigation(objective,nodes,selection)
  const selectPrimary=key=>setSelection({primary:key,secondary:null})
  const selectSecondary=key=>setSelection({primary:view.primary.key,secondary:key})
  const selectChart=key=>view.primary?.children.length ? selectSecondary(key) : selectPrimary(key)
  const dimension=nodes[0].dimension
  const general=!view.primary
  return <div className="paid-navigator">
    <div className="paid-selection-tabs" role="group" aria-label={dimension==='type'?'Seleccionar tipo de campaña':'Seleccionar plaza'}>
      <button type="button" aria-pressed={general} onClick={()=>selectPrimary(null)}>Vista general</button>
      {nodes.map(node=><button key={node.key} type="button" aria-pressed={view.primary?.key===node.key} onClick={()=>selectPrimary(node.key)}>{node.label}</button>)}
    </div>
    {view.primary?.children.length>0&&<div className="paid-child-picker"><p className="paid-eyebrow">{view.primary.children[0].dimension==='place'?'Plazas':'Tipos de campaña'} · {view.primary.label}</p><div className="paid-selection-tabs" role="group" aria-label={view.primary.children[0].dimension==='place'?'Seleccionar plaza del esfuerzo':'Seleccionar tipo de campaña de la plaza'}>
      <button type="button" aria-pressed={!view.secondary} onClick={()=>selectSecondary(null)}>Total de {view.primary.label}</button>
      {view.primary.children.map(node=><button key={node.key} type="button" aria-pressed={view.secondary?.key===node.key} onClick={()=>selectSecondary(node.key)}>{node.label}</button>)}
    </div></div>}
    <div className="paid-detail-chart">
      <section className="paid-selected-detail" aria-label="Datos de la selección" data-insight-anchor={`paid-${platform}-${view.path}`}>
        <header><p className="paid-breadcrumb">{view.breadcrumbs.join(' / ')}</p><h4>{general?'Total del objetivo':view.current.label}</h4>{view.current.context?.length>0&&<p className="paid-muted">{view.current.context.join(' · ')}</p>}</header>
        <div aria-live="polite"><Metrics totals={view.current} objective={objective.label} previous={previousScope(previous,view.primary,view.secondary)} year={previousScope(year,view.primary,view.secondary)} omitFinance={general&&onlyObjective}/></div>
        <CampaignList key={view.path} campaigns={view.current.campaigns} objective={objective.label}/>
      </section>
      <PaidComparisonChart key={view.chartNodes.map(node=>node.key).join('|')} nodes={view.chartNodes} selectedKey={view.chartKey} onSelect={selectChart} metric={metric} onMetricChange={onMetricChange} objective={objective.label} scope={view.scope} controlId={`paid-chart-${platform}-${controlId}`}/>
    </div>
  </div>
}

function ObjectiveExplorer({objective, platform, previous, year, onlyObjective}) {
  const [mode,setMode] = useState('type')
  const [metric,setMetric] = useState('result')
  const nodes = useMemo(()=>buildPaidBreakdown(objective,mode),[objective,mode])
  const both = objective.types.length>1 && objective.places.length>1
  const context = [objective.types.length===1 && objective.types[0].label,objective.places.length===1 && objective.places[0].label].filter(Boolean)
  const dimension = nodes[0]?.dimension
  return <section className="paid-objective" aria-label={`Resultados de ${objective.label}`}>
    <header data-insight-anchor={`paid-${platform}-objective-${objective.key}`}><div><p className="paid-eyebrow">Resultados del objetivo</p><h3>{objective.label}</h3>{context.length>0 && <p className="paid-muted">{context.join(' · ')}</p>}</div></header>
    {!nodes.length&&<div><Metrics totals={objective} objective={objective.label} previous={previous} year={year} omitFinance={onlyObjective}/></div>}
    {nodes.length>0 ? <section className="paid-breakdown" aria-label="Desglose del objetivo">
      <div className="paid-breakdown-header"><div><h3>Desglose por {dimension==='type'?'tipo de campaña':'plaza'}</h3><p className="paid-muted">Selecciona una etiqueta para consultar sus cifras y compararlas.</p></div>
        {both && <div className="paid-group-switch" role="group" aria-label="Agrupar desglose por">{[['type','Tipo de campaña'],['place','Plaza']].map(([value,label])=><button key={value} type="button" aria-pressed={mode===value} onClick={()=>setMode(value)}>{label}</button>)}</div>}
      </div>
      <BreakdownNavigator key={mode} nodes={nodes} objective={objective} platform={platform} metric={metric} onMetricChange={setMetric} previous={previous} year={year} onlyObjective={onlyObjective}/>
    </section> : <CampaignList campaigns={objective.campaigns} objective={objective.label}/>}
  </section>
}

export function PaidMediaExplorer({platform, month, campaigns = [], projections = [], allCampaigns = [], executive, breakdownNotes}) {
  const [selected,setSelected] = useState('')
  const model = useMemo(()=>buildPaidMediaModel({campaigns,projections,platform,month}),[campaigns,projections,platform,month])
  const priorMonth = prevMonth(month)
  const yearMonth = month ? `${Number(month.slice(0,4))-1}${month.slice(4)}` : null
  const prior = useMemo(()=>buildPaidMediaModel({campaigns:allCampaigns,platform,month:priorMonth}),[allCampaigns,platform,priorMonth])
  const year = useMemo(()=>buildPaidMediaModel({campaigns:allCampaigns,platform,month:yearMonth}),[allCampaigns,platform,yearMonth])
  const objective = model.objectives.find(row=>row.key===selected) || model.objectives[0]
  if (!objective) return <div className="paid-explorer paid-empty" role="status"><h3>Sin pauta registrada para este periodo</h3><p>Las campañas y proyecciones de la plataforma aparecerán aquí cuando se agreguen al Sheet.</p></div>
  return <div className="paid-explorer">
    <div className="paid-investment-row"><section className="paid-investment" data-insight-anchor={`paid-${platform}-investment`}>
      <p className="paid-eyebrow">Paid Media · Total de la plataforma</p>
      <dl className="paid-kpi-rows paid-platform-kpi"><PaidMetricRow label="Inversión total" value={model.spend} target={model.budget} referenceLabel="Presupuesto" comparisonLabel="vs presupuesto" kind="budget" format={money} previous={prior.spend} year={year.spend}/></dl>
    </section>{executive}</div>
    {model.objectives.length>1 && <div className="paid-objective-picker"><p className="paid-eyebrow">Consultar resultados por objetivo</p><div className="paid-objective-buttons" role="group" aria-label="Seleccionar objetivo">{model.objectives.map(item=><button key={item.key} type="button" aria-pressed={objective.key===item.key} onClick={()=>setSelected(item.key)}><span>{item.label}</span></button>)}</div></div>}
    <ObjectiveExplorer key={`${platform}-${month}-${objective.key}`} objective={objective} platform={platform} onlyObjective={model.objectives.length===1} previous={prior.objectives.find(item=>item.key===objective.key)} year={year.objectives.find(item=>item.key===objective.key)}/>
    {breakdownNotes}
  </div>
}
