import {createHmac} from 'node:crypto'
export async function driveRequest(action,fields={}) {
  const url=process.env.GOOGLE_STORAGE_URL,secret=process.env.GOOGLE_STORAGE_SECRET
  if(!url || !secret || secret.length<32) throw Object.assign(new Error('Falta conectar Google Drive. Configura GOOGLE_STORAGE_URL y GOOGLE_STORAGE_SECRET en Vercel.'),{status:503})
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(url)) throw Object.assign(new Error('GOOGLE_STORAGE_URL debe ser la URL /exec de la aplicación de Apps Script.'),{status:503})
  const namespace=process.env.CONTENT_NAMESPACE || 'pizza-deprizza:v1'
  if(!/^[a-zA-Z0-9:_-]{1,80}$/.test(namespace)) throw Object.assign(new Error('CONTENT_NAMESPACE no válido'),{status:503})
  const payload=JSON.stringify({action,namespace,...fields}),timestamp=Date.now()
  const signature=createHmac('sha256',secret).update(`${timestamp}\n${payload}`).digest('hex')
  let response,data
  try {
    response=await fetch(url,{method:'POST',redirect:'follow',headers:{'Content-Type':'application/json'},body:JSON.stringify({payload,timestamp,signature}),signal:AbortSignal.timeout(25000)})
    data=await response.json()
  } catch {
    throw Object.assign(new Error('No se pudo comunicar con Apps Script. Revisa la URL /exec y que la implementación permita el acceso indicado en la guía.'),{status:502})
  }
  if(!response.ok || !data.ok) {
    const code=Number(data.status)
    throw Object.assign(new Error(data.error || 'Google Drive no pudo completar el guardado.'),{status:[400,403,404,409,429,503].includes(code)?code:502})
  }
  return data
}
