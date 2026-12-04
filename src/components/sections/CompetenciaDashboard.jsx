import {useId,useMemo,useState} from 'react'
import {Facebook,Instagram,Music2,Users} from 'lucide-react'
import {SectionHeader,EmptyState} from '../ui/SectionHeader'
import {PlatformSubnav} from '../ui/PlatformSubnav'
import {DataTable} from '../ui/DataTable'
import {Pagination} from '../ui/Pagination'
import {CompetenciaHistory} from './Historical'
import {formatMonthLong} from '../../utils/format'
import {COMPETITION_METRICS,calculateQuarterBenchmark,calculateRanking,calculateShareOfVoice,calculateBenchmarkVariation,formatCompetitionPercent,formatRankingValue,getBrandAliases,isMainBrand,normalizePlatformKey,normalizeCompetitorId} from '../../utils/competitionAnalytics'
import './CompetenciaSection.css'
export const PLATFORM_CONFIG={facebook:{label:'Facebook',icon:Facebook,accent:'#f48416'},instagram:{label:'Instagram',icon:Instagram,accent:'#f48416'},tiktok:{label:'TikTok',icon:Music2,accent:'#f48416'}}
const metrics=COMPETITION_METRICS.filter(metric=>metric.key!=='seguidores')
const signed=value=>`${value>0?'+':value<0?'−':''}${Math.abs(value).toLocaleString('es-MX',{maximumFractionDigits:1})}%`
function BenchmarkMetric({metric,current,benchmark}){
 const delta=calculateBenchmarkVariation(current,benchmark)
 const tone=metric.key==='posts'||delta===0?'neutral':delta>0?'positive':'negative'
 return <article className="competition-stat" data-insight-anchor={`competition-benchmark-${metric.key}`}><h3>{metric.label}</h3><div className="competition-value-row"><strong>{formatRankingValue(current,metric)}</strong>{delta!=null&&<span className={`competition-delta ${tone}`}>{signed(delta)}</span>}</div><p>{benchmark==null?'Sin referencia trimestral':<>Benchmark <b>{formatRankingValue(benchmark,metric)}</b></>}</p></article>
}
export function CompetitionRanking({ranking,metric}){
 const [page,setPage]=useState(0)
 const size=8
 const pageCount=Math.max(1,Math.ceil(ranking.length/size))
 const visiblePage=Math.min(page,pageCount-1)
 const rows=ranking.slice(visiblePage*size,(visiblePage+1)*size)
 const min=Math.min(0,...ranking.map(row=>row.value)),max=Math.max(0,...ranking.map(row=>row.value)),range=max-min||1
 return <><figure className="competition-bars" aria-label={`Ranking de ${metric.label}`}>{rows.map(row=><div className={`competition-bar-row ${row.isBrand?'is-brand':''}`} key={row.competidor}><div className="competition-profile"><span>{row.position}.</span><b>{row.competidor}</b></div><div className="competition-track" aria-hidden="true"><i style={{left:`${-min/range*100}%`}}/><span style={{left:`${(Math.min(0,row.value)-min)/range*100}%`,width:`${Math.abs(row.value)/range*100}%`}}/></div><strong>{formatRankingValue(row.value,metric)}</strong></div>)}<figcaption>{metric.label} · Mismo indicador y periodo para todos los perfiles</figcaption></figure><Pagination page={visiblePage} pageCount={pageCount} onChange={setPage} label="Páginas del ranking" /></>
}
export function CompetenciaSection({platform,allData=[],selectedMonth,brandId,brandConfig,loading}){
 const cfg=PLATFORM_CONFIG[platform]||PLATFORM_CONFIG.facebook
 const [selectedMetric,setSelectedMetric]=useState('interaccion'),[historyOpen,setHistoryOpen]=useState(false)
 const controlId=useId()
 const platformRows=useMemo(()=>allData.filter(row=>normalizePlatformKey(row.red)===normalizePlatformKey(platform)),[allData,platform])
 const currentRows=useMemo(()=>platformRows.filter(row=>row.mes===selectedMonth),[platformRows,selectedMonth])
 const aliases=useMemo(()=>getBrandAliases(brandId||'pizza-deprizza',brandConfig?.nombre||'Pizza Deprizza'),[brandId,brandConfig?.nombre])
 const currentBrand=currentRows.findLast(row=>isMainBrand(row,aliases))
 const benchmark=useMemo(()=>calculateQuarterBenchmark(platformRows,platform,selectedMonth),[platformRows,platform,selectedMonth])
 const participation=useMemo(()=>calculateShareOfVoice(currentRows,aliases),[currentRows,aliases])
 const metric=COMPETITION_METRICS.find(row=>row.key===selectedMetric)||COMPETITION_METRICS[3]
 const ranking=useMemo(()=>calculateRanking(platformRows,platform,selectedMonth,metric,aliases),[platformRows,platform,selectedMonth,metric,aliases])
 const historyRows=platformRows.filter(row=>row.mes<=selectedMonth)
 const comparableProfiles=new Map()
 for(const row of historyRows){
  const name=normalizeCompetitorId(row.competidor)
  if(!name)continue
  for(const item of COMPETITION_METRICS){
   if(!Number.isFinite(row[item.key]))continue
   const key=JSON.stringify([name,item.key])
   if(!comparableProfiles.has(key))comparableProfiles.set(key,new Set())
   comparableProfiles.get(key).add(row.mes)
  }
 }
 const hasHistory=[...comparableProfiles.values()].some(months=>months.size>=2)
 if(loading)return <div className="rounded-2xl skeleton h-96"/>
 if(!selectedMonth||!currentRows.length)return <div className="space-y-6"><PlatformSubnav platform={platform} accent={cfg.accent}/><SectionHeader icon={cfg.icon} title="Competencia" subtitle={cfg.label}/><EmptyState icon={Users} title="Sin datos de competencia" message="No hay datos para el periodo seleccionado."/></div>
 return <div className="competition-page">
  <PlatformSubnav platform={platform} accent={cfg.accent}/>
  <SectionHeader icon={cfg.icon} title={`Competencia · ${cfg.label}`} subtitle={`${formatMonthLong(selectedMonth)} · ${participation.competitorsCount} perfiles analizados`} accentColor={cfg.accent}/>
  <section className="competition-panel" aria-label="Panorama del mes"><header><h2>Panorama del mes</h2><p>Participación dentro del grupo de perfiles analizados</p></header>
   <div className="competition-shares">{[{label:'Participación en contenido',value:participation.postsShare,actual:participation.brandPosts,total:participation.totalPosts,unit:'publicaciones'},{label:'Participación en interacciones',value:participation.interactionShare,actual:participation.brandInteraction,total:participation.totalInteraction,unit:'interacciones'}].map(item=><article className="competition-stat" key={item.label}><h3>{item.label}</h3><strong className="competition-share-value">{item.value==null?'—':`${item.value.toFixed(1)}%`}</strong><p>{participation.hasBrand?`${formatRankingValue(item.actual,{type:'number'})} de ${formatRankingValue(item.total,{type:'number'})} ${item.unit}`:'Sin registro de Pizza Deprizza para calcular participación'}</p></article>)}</div>
   <div className="competition-benchmark-heading"><h3>Resultados vs benchmark trimestral</h3><p>{benchmark.rowsUsed?`${benchmark.quarter.label} · Marca y competidores${benchmark.partial?' · Datos parciales':''}`:'Sin datos del trimestre anterior'}</p></div>
   <div className="competition-benchmark">{metrics.map(item=><BenchmarkMetric key={item.key} metric={item} current={currentBrand?.[item.key]} benchmark={benchmark.benchmark?.[item.key]}/>)}</div>
   <p className="competition-method">Referencia: promedio de los registros disponibles de la marca y sus competidores en el trimestre anterior. Crecimiento: nuevos seguidores netos / comunidad al inicio del mes.</p>
  </section>
  <section className="competition-panel" aria-label="Ranking competitivo"><header className="competition-ranking-header"><div><h2>Ranking competitivo</h2><p>{ranking.brandPosition?`Pizza Deprizza ocupa el lugar #${ranking.brandPosition} de ${ranking.total} perfiles en ${metric.label.toLowerCase()}`:'Sin registro numérico de la marca para este indicador'}</p></div><label htmlFor={controlId}>Comparar<select id={controlId} value={selectedMetric} onChange={event=>setSelectedMetric(event.target.value)}>{COMPETITION_METRICS.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}</select></label></header>{ranking.ranking.length?<CompetitionRanking ranking={ranking.ranking} metric={metric}/>:<p>Sin valores disponibles para este indicador.</p>}</section>
  <details className="competition-panel competition-disclosure" onToggle={event=>setHistoryOpen(event.currentTarget.open)}><summary><strong>Evolución y referencia histórica</strong><span>{hasHistory?'Consultar tendencia':'Sin datos históricos suficientes'}</span></summary>{hasHistory&&historyOpen?<CompetenciaHistory key={`${platform}-${selectedMonth}`} embedded platform={platform} allData={platformRows} currentMonth={selectedMonth} brandId={brandId||'pizza-deprizza'} brandConfig={brandConfig||{nombre:'Pizza Deprizza'}}/>:<p>La gráfica aparecerá cuando existan al menos dos meses para comparar en esta plataforma.</p>}</details>
  <details className="competition-panel competition-disclosure"><summary><strong>Ver detalle de los {participation.competitorsCount} perfiles</strong></summary><DataTable columns={[
   {key:'competidor',label:'Competidor',bold:true},
   {key:'seguidores',label:'Seguidores',align:'right',render:value=>formatRankingValue(value,{type:'number'})},
   {key:'nuevos_seguidores_netos',label:'Nuevos seguidores netos',align:'right',render:value=>formatRankingValue(value,{type:'number'})},
   {key:'crecimiento_pct',label:'Crecimiento',align:'right',render:value=>formatCompetitionPercent(value)},
   {key:'posts',label:'Posts',align:'right',render:value=>formatRankingValue(value,{type:'number'})},
   {key:'interaccion',label:'Interacciones',align:'right',render:value=>formatRankingValue(value,{type:'number'})},
   {key:'engagement_pct',label:'Engagement',align:'right',render:value=>formatCompetitionPercent(value)},
  ]} data={currentRows}/></details>
 </div>
}
