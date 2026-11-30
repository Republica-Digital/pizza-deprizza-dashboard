import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
const digest = s => createHash('sha256').update(String(s)).digest()
const same = (a,b) => timingSafeEqual(digest(a),digest(b))
function config() {
  const {ADMIN_PASSWORD,CLIENT_PASSWORD,SESSION_SECRET}=process.env
  if(!ADMIN_PASSWORD || !CLIENT_PASSWORD || ADMIN_PASSWORD===CLIENT_PASSWORD || !SESSION_SECRET || SESSION_SECRET.length<32) throw Object.assign(new Error('Configura dos contraseñas distintas y SESSION_SECRET de al menos 32 caracteres en el servidor.'),{status:503})
  return {ADMIN_PASSWORD,CLIENT_PASSWORD,SESSION_SECRET}
}
export function passwordRole(password) {
  const c=config()
  if(same(password,c.ADMIN_PASSWORD)) return 'editor'
  if(same(password,c.CLIENT_PASSWORD)) return 'client'
  return null
}
const stamp = c => digest(`${c.ADMIN_PASSWORD}\0${c.CLIENT_PASSWORD}`).toString('base64url')
export function signSession(role) {
  const c=config()
  const body=Buffer.from(JSON.stringify({role,exp:Date.now()+12*3600000,stamp:stamp(c)})).toString('base64url')
  return `${body}.${createHmac('sha256',c.SESSION_SECRET).update(body).digest('base64url')}`
}
export function getSession(req) {
  const token=String(req.headers.cookie || '').split(';').map(s=>s.trim()).find(s=>s.startsWith('pizza_session='))?.slice(14)
  if(!token) return null
  try {
    const c=config(); const [body,sig]=token.split('.')
    const expected=createHmac('sha256',c.SESSION_SECRET).update(body).digest('base64url')
    if(!same(sig,expected)) return null
    const data=JSON.parse(Buffer.from(body,'base64url').toString())
    return data.exp>Date.now() && data.stamp===stamp(c) && ['editor','client'].includes(data.role) ? {role:data.role} : null
  } catch { return null }
}
export function sessionCookie(token) {
  return `pizza_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${token?43200:0}${process.env.NODE_ENV==='production'||process.env.VERCEL?'; Secure':''}`
}
