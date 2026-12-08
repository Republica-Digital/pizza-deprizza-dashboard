import { pizzaTheme } from './brandTheme.js'
// Contract verified against the nine tabs of Dashboard Pizza Deprizza.
export const BRAND_ID = 'pizza-deprizza'
export const SHEET_ID = '1L4D2uoSel4MPh059J1i3kfXhdSXBZtB0_i94vbBwtEU'
export const SHEETS = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', proyecciones: 'Proyección', campanas: 'Campañas', topPosts: 'Top Post', sentiment: 'Sentiment', sentimentCapturas: 'sentiment_capturas', competencia: 'Competencia' }
export const OPTIONAL_PAID_SHEETS = { facebookPaid: 'Facebook_Paid', instagramPaid: 'Instagram_Paid', tiktokPaid: 'TikTok_Paid' }
export const brandConfig = { marca_id: BRAND_ID, nombre: 'Pizza Deprizza', color_primario: pizzaTheme.primary, logo_url: '' }
export const key = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
export function number(value) {
  if (value == null || String(value).trim() === '') return undefined
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  const s = String(value).trim().replace(/[$,%\s]/g, '')
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}
function ratio(value) {
  const n = number(value)
  return n === undefined ? undefined : String(value).includes('%') ? n / 100 : n
}
export function date(value) {
  const s = String(value ?? '').trim()
  if (/^\d{5}(?:\.\d+)?$/.test(s)) {
    const serial=Number(s)
    if(serial>=25569&&serial<=109574)return new Date((Math.floor(serial)-25569)*86400000).toISOString().slice(0,10)
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0,10)
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`
  return null
}
export function monthOf(r) {
  const m = String(r.mes ?? '').trim()
  if (/^\d{4}-(0[1-9]|1[0-2])(?:-|$)/.test(m)) return m.slice(0,7)
  const monthDate=date(m)
  if(monthDate)return monthDate.slice(0,7)
  const year = Number(r.ano)
  const named = months.findIndex(v => key(v) === key(m) || key(v).slice(0,3) === key(m)) + 1
  const numeric = /^\d{1,2}$/.test(m) ? Number(m) : named
  if (year >= 2000 && year <= 2200 && numeric >= 1 && numeric <= 12) return `${year}-${String(numeric).padStart(2,'0')}`
  return date(r.fecha)?.slice(0,7) || null
}
export function platform(v) {
  return ({fb:'facebook',facebook:'facebook',ig:'instagram',instagram:'instagram',tt:'tiktok',tiktok:'tiktok',meta:'meta'})[key(v)] || String(v || '').toLowerCase()
}
export function normalizePizzaRow(original, sheet) {
  const r = Object.fromEntries(Object.entries(original).map(([k,v]) => [key(k),v]))
  const out = { ...original, marca: BRAND_ID, mes: monthOf(r), fecha: date(r.fecha) || date(r.mes) }
  const aliases = {
    megustadepaginapagados:'me_gusta_pagina_pagados', seguidorespagados:'seguidores_pagados', seguidores:'seguidores', nuevosseguidores:'nuevos_seguidores', publicaciones:'publicaciones', alcance:'alcance', impresiones:'impresiones',
    interacciontotal:'interacciones', interacciones:'interacciones', interaccion:'interacciones', reproduccionesdevideo:'views', views:'views', reproduccionescompletas:'reproducciones_completas',
    inversion:'inversion', presupuesto:'presupuesto', resultados:'resultado', resultado:'resultado', cpr:'cpr_meta',
    comentarios:'comentarios', reacciones:'reacciones', likes:'likes', guardados:'guardados', compartidos:'compartidos', 
  }
  aliases.visitasalperfil = 'visitas_perfil'
  for (const [source,target] of Object.entries(aliases)) if (r[source] !== undefined) out[target] = number(r[source])
  for (const [source,target] of Object.entries({engagementrate:'engagement_rate', vtr:'vtr', rtr:'rtr', rtrpct:'rtr', crecimientopct:'crecimiento_pct', engagementpct:'engagement_pct', positivopct:'positivo_pct', neutropct:'neutro_pct', negativopct:'negativo_pct'})) {
    if (r[source] !== undefined) out[target] = ratio(r[source])
  }
  out.plataforma = platform(r.plataforma || r.medio || r.red)
  for (const [source,target] of Object.entries({nombrecampana:'nombre_campana',tipocampana:'tipo_campana',objetivo:'objetivo',plaza:'plaza',tipotop:'tipo_top',descripcion:'descripcion',imagenurl:'imagen_url',embedurl:'embed_url',titulo:'titulo',competidor:'competidor'})) if (r[source] !== undefined) out[target] = r[source]
  if (sheet === 'competencia') {
    out.red = out.plataforma
    out.posts = number(r.posts)
    out.interaccion = number(r.interaccion ?? r.interacciones)
    const netSource=r.nuevosseguidoresnetos ?? r.nuevosseguidores ?? r.crecimientopct
    if(r.nuevosseguidoresnetos===undefined&&r.nuevosseguidores===undefined&&String(netSource??'').includes('%')) {
      out.crecimiento_pct=ratio(netSource)
    } else {
      const net=number(netSource)
      out.nuevos_seguidores_netos=net
      const opening=out.seguidores!==undefined&&net!==undefined?out.seguidores-net:undefined
      out.crecimiento_pct=opening>0?net/opening:undefined
    }
  }
  if (sheet === 'proyecciones') {
    out.metrica = r.objetivo
    out.proyeccion = number(r.resultados)
    out.meta = number(r.resultados)
  }
  if (sheet === 'sentiment') for (const name of ['positivo_pct','neutro_pct','negativo_pct']) if (out[name] !== undefined) out[name] *= 100
  if (sheet === 'proyecciones' && out.rtr !== undefined) {out.rtr *= 100;out.metrica_rtr = 'RTR'}
  // Completion views are not six-second views. Preserve them separately.
  return out
}
