import {safeNumber,formatMonthLong,formatMonthShort} from './format.js'
import {getCampaignPlatform,tipoCampanaToBucket,normalizeMetricKey,buildCampaignPerformance} from './campaigns.js'
import {findingCards} from './findingCards.js'
import {recommendationGroups} from './recommendationGroups.js'

export const REPORT_PLATFORMS={facebook:'Facebook',instagram:'Instagram',meta:'Meta · Campañas híbridas',tiktok:'TikTok'}
const n=value=>safeNumber(value)
export const reportNumber=value=>value==null?'-':n(value).toLocaleString('es-MX',{maximumFractionDigits:0})
export const reportCurrency=value=>value==null?'-':n(value).toLocaleString('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:2})
export const reportPercent=value=>value==null?'-':`${n(value).toLocaleString('es-MX',{maximumFractionDigits:2})}%`

export function campaignsForProjection(row,campaigns=[]) {
 const keys=[row.objetivo,row.metrica].map(normalizeMetricKey).filter(Boolean)
 return campaigns.filter(c=>getCampaignPlatform(c)===String(row.plataforma||'').toLowerCase().trim()
  &&(!row.mes||c.mes===row.mes)
  &&(c._bucket||tipoCampanaToBucket(c.tipo_campana))===tipoCampanaToBucket(row.tipo_campana||'AON')
  &&keys.includes(normalizeMetricKey(c._objective||c.objetivo_detectado||c.objetivo||''))
  &&(!row.plaza||normalizeMetricKey(c.plaza)===normalizeMetricKey(row.plaza)))
}

export function projectionActual(row,campaigns=[]) {
 const matching=campaignsForProjection(row,campaigns)
 return {resultado:matching.reduce((sum,c)=>sum+n(c.resultado),0),inversion:matching.reduce((sum,c)=>sum+n(c.inversion),0)}
}

export function reportFindings(document,scopes) {
 if(!document)return []
 return Object.entries(document.groups||{}).filter(([id])=>scopes.includes(id.split(':')[0]))
  .flatMap(([id,group])=>findingCards(group.blocks).map(card=>({...card,title:card.title||group.label,source:id,target:group.target})))
}

export function buildReportData({filteredData={},allData={},selectedMonth,editorialDocument}) {
 const campaigns=filteredData.campanas||[],projections=filteredData.proyecciones||[]
 const social=['facebook','instagram','tiktok']
 const investment=campaigns.reduce((s,c)=>s+n(c.inversion),0)
 const summary=[
  {label:'Comunidad total',value:reportNumber(social.reduce((s,p)=>s+n(filteredData[p]?.seguidores),0))},
  {label:'Alcance / visualizaciones',value:reportNumber(n(filteredData.facebook?.alcance)+n(filteredData.instagram?.alcance)+n(filteredData.tiktok?.views))},
  {label:'Interacciones',value:reportNumber(social.reduce((s,p)=>s+n(filteredData[p]?.interacciones),0))},
  {label:'Inversión',value:reportCurrency(investment)},
 ]
 const sections=[]
 const add=(key,title,metrics,headers,rows,options={})=>sections.push({key,title,metrics,headers,rows,findings:reportFindings(editorialDocument,[key]),...options})
 add('overview','Resumen ejecutivo',summary,['Plataforma','Comunidad','Alcance / views','Interacciones'],social.map(p=>[REPORT_PLATFORMS[p],reportNumber(filteredData[p]?.seguidores),reportNumber(filteredData[p]?.[p==='tiktok'?'views':'alcance']),reportNumber(filteredData[p]?.interacciones)]))
 const investmentRows=Object.entries(REPORT_PLATFORMS).map(([p,label])=>{
  const actual=campaigns.filter(c=>getCampaignPlatform(c)===p).reduce((s,c)=>s+n(c.inversion),0)
  const target=projections.filter(r=>r.plataforma===p).reduce((s,r)=>s+n(r.presupuesto),0)
  return {p,label,actual,target}
 }).filter(r=>r.actual||r.target)
 add('investment','Distribución de inversión',summary.slice(3),['Plataforma','Presupuesto','Inversión real','Disponible'],investmentRows.map(r=>[r.label,reportCurrency(r.target),reportCurrency(r.actual),reportCurrency(r.target-r.actual)]),{barChart:investmentRows.map(r=>({label:r.label,value:r.actual}))})
 for(const [platform,label] of Object.entries(REPORT_PLATFORMS)) {
  const data=filteredData[platform]
  const paid=campaigns.filter(c=>getCampaignPlatform(c)===platform)
  const targets=projections.filter(r=>r.plataforma===platform)
  if(platform!=='meta'&&data) {
   const primary=platform==='tiktok'?'views':'alcance'
   const metrics=[{label:'Comunidad',value:reportNumber(data.seguidores)},{label:platform==='tiktok'?'Visualizaciones':'Alcance',value:reportNumber(data[primary])},{label:'Interacciones',value:reportNumber(data.interacciones)},{label:'Engagement',value:reportPercent(n(data.engagement_rate)*100)}]
   const rows=[['Nuevos seguidores',reportNumber(data.nuevos_seguidores)],['Publicaciones',reportNumber(data.publicaciones)],['Comentarios',reportNumber(data.comentarios)],['Likes / reacciones',reportNumber(data.likes??data.reacciones)],['Guardados',reportNumber(data.guardados)],['Compartidos',reportNumber(data.compartidos)],['Reproducciones de video',reportNumber(data.views)]]
   if(platform==='tiktok')rows.push(['Reproducciones completas',reportNumber(data.reproducciones_completas)],['VTR',reportPercent(n(data.vtr)*100)])
   else rows.push(['Impresiones',reportNumber(data.impresiones)],['Visitas al perfil',reportNumber(data.visitas_perfil)])
   add(platform,`${label} · Desempeño`,metrics,['Indicador','Resultado'],rows)
   const historical=(allData[platform]||[]).filter(r=>r.mes&&r.mes<=selectedMonth)
   const months=[...new Set(historical.map(r=>r.mes))].sort().slice(-6)
   if(months.length>1)add(`${platform}/historico`,`${label} · Evolución mensual`,[],['Mes','Comunidad','Alcance / views','Interacciones'],months.map(month=>{
    const rows=historical.filter(r=>r.mes===month).sort((a,b)=>String(a.fecha||'').localeCompare(String(b.fecha||'')))
    return [formatMonthShort(month),reportNumber(rows.at(-1)?.seguidores),reportNumber(rows.reduce((s,r)=>s+n(r[primary]),0)),reportNumber(rows.reduce((s,r)=>s+n(r.interacciones),0))]
   }))
  }
  if(paid.length||targets.length) {
   const actual=buildCampaignPerformance(paid,platform)
   const objectives=new Map()
   for(const r of targets){const key=normalizeMetricKey(r.objetivo||r.metrica);const entry=objectives.get(key)||{label:r.objetivo||r.metrica,target:0};entry.target+=n(r.proyeccion??r.meta);objectives.set(key,entry)}
   for(const [key,value] of Object.entries(actual))if(!objectives.has(key))objectives.set(key,{label:value.objetivo,target:null})
   const metrics=[{label:'Inversión real',value:reportCurrency(paid.reduce((s,r)=>s+n(r.inversion),0))},{label:'Presupuesto',value:reportCurrency(targets.reduce((s,r)=>s+n(r.presupuesto),0))},{label:'Campañas',value:String(paid.length)},{label:'Objetivos',value:String(objectives.size)}]
   add(`${platform}/paid-media`,platform==='meta'?'Campañas híbridas · Meta':`${label} · Paid Media`,metrics,['Objetivo','Resultado','Proyección','Cumplimiento','Costo real'],[...objectives].map(([key,r])=>{
    const real=actual[key];const cpm=/alcance|reach/.test(key)
    return [r.label,reportNumber(real?.resultado),reportNumber(r.target),r.target&&real?reportPercent(real.resultado/r.target*100):'-',real?.resultado?`${reportCurrency(real.inversion/real.resultado*(cpm?1000:1))}${cpm?' / mil alcanzados':''}`:'-']
   }))
   add(`${platform}/campaign-detail`,`${platform==='meta'?'Meta · Híbridas':label} · Detalle de campañas`,[],['Campaña / plaza','Objetivo','Inversión','Resultado','Costo real'],paid.map(r=>{
    const key=normalizeMetricKey(r._objective||r.objetivo);const cpm=/alcance|reach/.test(key)
    return [`${r.nombre_campana||'Campaña'}${r.plaza?`\n${r.plaza}`:''}`,r._objective||r.objetivo||'-',reportCurrency(r.inversion),reportNumber(r.resultado),n(r.resultado)?reportCurrency(n(r.inversion)/n(r.resultado)*(cpm?1000:1)):'-']
   }),{skipIfEmpty:true})
  }
  if(platform!=='meta') {
   const posts=(filteredData.topPosts||[]).filter(r=>r.plataforma===platform)
   if(posts.length)add(`${platform}/top-post`,`${label} · Contenidos destacados`,[],['Clasificación','Contenido','Alcance','Interacciones','Views'],posts.map(r=>[r.clasificacion||r.tipo_top||'-',r.descripcion||'-',reportNumber(r.alcance),reportNumber(r.interacciones),reportNumber(r.views)]),{posts})
   const competitors=(filteredData.competencia||[]).filter(r=>(r.plataforma||r.red)===platform)
   if(competitors.length)add(`${platform}/competencia`,`${label} · Competencia`,[],['Marca','Comunidad','Crecimiento','Posts','Engagement','Interacciones'],competitors.map(r=>[r.competidor,reportNumber(r.seguidores),reportPercent(n(r.crecimiento_pct)*100),reportNumber(r.posts),reportPercent(n(r.engagement_pct)*100),reportNumber(r.interaccion??r.interacciones)]))
  }
 }
 if(projections.length)add('proyecciones','Proyecciones por plataforma y plaza',[],['Medio / plaza','Objetivo','Presupuesto','Proyección','Resultado','Cumplimiento'],projections.map(r=>{
  const actual=projectionActual(r,campaigns),goal=n(r.proyeccion??r.meta)
  return [`${REPORT_PLATFORMS[r.plataforma]||r.plataforma}\n${r.plaza||'Todas las plazas'}`,r.objetivo||r.metrica,reportCurrency(r.presupuesto),reportNumber(goal),reportNumber(actual.resultado),goal?reportPercent(actual.resultado/goal*100):'-']
 }))
 const sentiment=filteredData.sentiment
 if(sentiment)add('sentiment','Sentiment y conversación',[],['Positivo','Neutro','Negativo'],[[reportPercent(sentiment.positivo_pct),reportPercent(sentiment.neutro_pct),reportPercent(sentiment.negativo_pct)]],{description:sentiment.descripcion,captures:filteredData.sentimentCapturas||[]})
 const conclusions=recommendationGroups(editorialDocument?.recommendations||[])
 for(const [category,title] of [['learning','Aprendizajes'],['recommendation','Recomendaciones']]) {
  const cards=findingCards(conclusions[category])
  if(cards.length)add(`conclusions-${category}`,title,summary,[],[],{findings:cards,findingsOnly:true})
 }
 const used=new Set(sections.flatMap(s=>s.findings.map(c=>c.source).filter(Boolean)))
 const extras=Object.entries(editorialDocument?.groups||{}).filter(([id,g])=>g.blocks?.length&&!used.has(id)).flatMap(([id,g])=>findingCards(g.blocks).map(c=>({...c,title:c.title||g.label,source:id})))
 if(extras.length)add('additional-findings','Otros hallazgos del periodo',summary,[],[],{findings:extras,findingsOnly:true})
 return {period:formatMonthLong(selectedMonth),selectedMonth,summary,investment,sections:sections.filter(s=>!s.skipIfEmpty||s.rows.length)}
}
