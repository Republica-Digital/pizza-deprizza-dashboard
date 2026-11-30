import {useMemo} from 'react'
import {MapPin} from 'lucide-react'
import {ALL_PLAZAS,plazaSummary} from '../../utils/plazas.js'
import {formatCurrency,formatNumber} from '../../utils/format.js'
export function PlazaTabs({options,selected,onSelect}){
 return <div className="plaza-tabs" role="group" aria-label="Filtrar por plaza">{[{key:ALL_PLAZAS,label:'Todas las plazas'},...options].map(option=><button type="button" key={option.key} aria-pressed={selected===option.key} onClick={()=>onSelect(option.key)}>{option.label}</button>)}</div>
}
export function PlazaBreakdown({options,selected,onSelect,campaigns,projections,platform}){
 const summary=useMemo(()=>plazaSummary(campaigns,projections,platform,selected),[campaigns,projections,platform,selected])
 const label=options.find(option=>option.key===selected)?.label||'Todas las plazas'
 return <section className="plaza-breakdown" aria-label={`Desglose por plaza · ${label}`} data-insight-anchor={`plaza-${platform}-${selected}`}>
  <header><MapPin size={20}/><div><h3>Desglose por plaza</h3><p>Selecciona una plaza para consultar sus totales y resultados.</p></div></header>
  <PlazaTabs options={options} selected={selected} onSelect={onSelect}/>
  <h4>{label}</h4>
  <div className="plaza-totals">{[['Inversión',formatCurrency(summary.spend)],['Presupuesto',formatCurrency(summary.budget)],['Campañas',summary.campaigns.length],['Objetivos',summary.objectives.length]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
  <div className="plaza-objectives">{summary.objectives.map(row=><article key={row.key}><h5>{row.label}</h5><div><span>Resultado<strong>{formatNumber(row.actual)}</strong></span><span>Proyección<strong>{row.target==null?'-':formatNumber(row.target)}</strong></span><span>Cumplimiento<strong>{row.target?`${(row.actual/row.target*100).toLocaleString('es-MX',{maximumFractionDigits:1})}%`:'-'}</strong></span></div></article>)}</div>
  <details className="plaza-campaigns" key={selected} open={selected!==ALL_PLAZAS}><summary>Campañas de {label.toLowerCase()} ({summary.campaigns.length})</summary><div className="plaza-campaign-table"><table><thead><tr><th>Campaña</th><th>Plaza</th><th>Objetivo</th><th>Inversión</th><th>Resultado</th></tr></thead><tbody>{summary.campaigns.map((row,index)=><tr key={`${row.nombre_campana}-${row.plaza}-${index}`} data-insight-anchor={`campaign-${platform}-${row.nombre_campana||index}-${row.plaza||'sin-plaza'}`.slice(0,180)}><td>{row.nombre_campana||'Campaña'}</td><td>{row.plaza||'Sin plaza'}</td><td>{row._objective||row.objetivo||'-'}</td><td>{formatCurrency(row.inversion)}</td><td>{formatNumber(row.resultado)}</td></tr>)}</tbody></table></div></details>
 </section>
}
