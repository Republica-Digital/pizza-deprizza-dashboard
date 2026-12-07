import {passwordRole,signSession,getSession,sessionCookie} from '../server/auth.js'
import {loadDocument,saveDocument,checkLoginLimit,uploadImage,loadImage} from '../server/storage.js'
import {validateDocument} from '../server/content.js'
import {SHEETS,SHEET_ID,OPTIONAL_PAID_SHEETS} from '../src/utils/pizzaSheet.js'
export async function bodyOf(req) {
  if(req.body && typeof req.body==='object') {if(Buffer.byteLength(JSON.stringify(req.body))>2900000)throw Object.assign(new Error('Contenido demasiado grande'),{status:413});return req.body}
  if(typeof req.body==='string') {if(Buffer.byteLength(req.body)>2900000)throw Object.assign(new Error('Contenido demasiado grande'),{status:413});return JSON.parse(req.body)}
  let body=''
  for await(const chunk of req) {body+=chunk; if(Buffer.byteLength(body)>2900000) throw Object.assign(new Error('Contenido demasiado grande'),{status:413})}
  return body?JSON.parse(body):{}
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  const send=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(data))}
  try {
    const url=new URL(req.url,'http://localhost')
    const action=url.searchParams.get('action')
    if(!['GET','POST','PUT','DELETE'].includes(req.method)) return send(405,{error:'Método no permitido'})
    if(req.method!=='GET') {
      const origin=req.headers.origin
      const host=process.env.VERCEL ? req.headers['x-forwarded-host'] || req.headers.host : req.headers.host
      if(!origin || new URL(origin).host!==host || !String(req.headers['content-type']).startsWith('application/json')) return send(403,{error:'Origen no permitido'})
    }
    if(action==='session') {
      if(req.method==='GET') return send(200,{session:getSession(req)})
      if(req.method==='DELETE') {res.setHeader('Set-Cookie',sessionCookie(''));return send(200,{ok:true})}
      if(req.method!=='POST') return send(405,{error:'Método no permitido'})
      if(!await checkLoginLimit(String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0])) return send(429,{error:'Demasiados intentos. Intenta de nuevo en 15 minutos.'})
      const body=await bodyOf(req)
      const role=typeof body.password==='string' && body.password.length<=1000 ? passwordRole(body.password) : null
      if(!role) return send(401,{error:'Contraseña incorrecta'})
      res.setHeader('Set-Cookie',sessionCookie(signSession(role)))
      return send(200,{session:{role}})
    }
    const session=getSession(req)
    if(!session) return send(401,{error:'Inicia sesión para continuar'})
    if(action==='sheets' && req.method==='GET') {
      const pairs=await Promise.all(Object.entries(SHEETS).map(async([key,name])=>{
        const r=await fetch(`https://docs.google.com/spreadsheets/d/${process.env.SHEET_ID || SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(name)}`,{signal:AbortSignal.timeout(20000)})
        const text=await r.text()
        if(!r.ok || /^\s*</.test(text)) throw Object.assign(new Error(`No se pudo leer ${name}. Comparte el Sheet como lector mediante enlace o publícalo como CSV.`),{status:502})
        return [key,text]
      }))
      const paidPairs=await Promise.all(Object.entries(OPTIONAL_PAID_SHEETS).map(async([key,name])=>{
        try {
          const r=await fetch(`https://docs.google.com/spreadsheets/d/${process.env.SHEET_ID || SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(name)}`,{signal:AbortSignal.timeout(5000)})
          const csv=await r.text()
          if(r.ok && !/^\s*</.test(csv)) return [key,csv]
        } catch { /* Optional data cannot block the existing dashboard. */ }
        return [key,'']
      }))
      return send(200,{sheets:Object.fromEntries([...pairs,...paidPairs])})
    }
    if(action==='image') {
      const month=url.searchParams.get('month'),id=url.searchParams.get('id')
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || ''))return send(400,{error:'Selecciona un mes válido'})
      if(req.method==='POST') {
        if(session.role!=='editor')return send(403,{error:'El acceso de cliente sólo permite lectura'})
        return send(200,await uploadImage(month,(await bodyOf(req)).src))
      }
      if(req.method!=='GET')return send(405,{error:'Método no permitido'})
      if(!/^[a-f0-9]{64}$/.test(id || ''))return send(400,{error:'Imagen no válida'})
      const image=await loadImage(month,id)
      if(!['image/png','image/jpeg','image/webp'].includes(image.mime))return send(502,{error:'Formato de imagen no válido'})
      res.statusCode=200;res.setHeader('Content-Type',image.mime);res.setHeader('Content-Disposition','inline');res.end(Buffer.from(image.base64,'base64'));return
    }
    if(action==='notes') {
      const month=url.searchParams.get('month')
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) return send(400,{error:'Selecciona un mes válido'})
      if(req.method==='GET') return send(200,{document:await loadDocument(month)})
      if(req.method!=='PUT') return send(405,{error:'Método no permitido'})
      if(session.role!=='editor') return send(403,{error:'El acceso de cliente sólo permite lectura'})
      const doc=validateDocument(await bodyOf(req),month)
      const saved=await saveDocument(month,doc)
      if(!saved) return send(409,{error:'Otro asesor guardó cambios en este periodo. Recarga el contenido antes de volver a editar.'})
      return send(200,{document:saved})
    }
    return send(404,{error:'Ruta no encontrada'})
  } catch(e) {return send(e.status || 500,{error:e.status?e.message:'No se pudo completar la operación. Intenta de nuevo.'})}
}
