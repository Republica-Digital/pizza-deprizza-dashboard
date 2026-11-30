import {BrandLogo} from '../ui/BrandLogo'
import {createContext,useContext,useEffect,useState} from 'react'
const AuthContext=createContext(null)
export const useAuth=()=>useContext(AuthContext)
export async function api(action,options={}) {
  const r=await fetch(`/api?${action}`,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...options.headers}})
  const data=await r.json()
  if(!r.ok) throw Object.assign(new Error(data.error || 'No se pudo completar la operación'),{status:r.status})
  return data
}
export function AuthGate({children}) {
  const [session,setSession]=useState(null),[loading,setLoading]=useState(true),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[preview,setPreview]=useState(false)
  useEffect(()=>{api('action=session').then(d=>setSession(d.session)).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[])
  const login=async e=>{e.preventDefault();setBusy(true);setError('');try{const d=await api('action=session',{method:'POST',body:JSON.stringify({password})});setPassword('');setSession(d.session)}catch(e){setError(e.message)}finally{setBusy(false)}}
  const logout=async()=>{try{await api('action=session',{method:'DELETE'});setSession(null);setPreview(false)}catch(e){setError(e.message)}}
  if(loading) return <div className="login-screen">Cargando acceso…</div>
  if(!session) return <div className="login-screen"><form className="login-card" onSubmit={login}><p className="eyebrow">Resultados digitales</p><h1 className="login-brand"><BrandLogo className="login-logo" /></h1><p>Ingresa tu contraseña para consultar el informe.</p><label htmlFor="password">Contraseña</label><input id="password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/>{error && <p role="alert">{error}</p>}<button disabled={busy}>{busy?'Validando…':'Entrar al dashboard'}</button></form></div>
  return <AuthContext.Provider value={{role:session.role,canEdit:session.role==='editor'&&!preview,preview}}><div className="access-bar"><span>{session.role==='editor'?(preview?'Vista de cliente':'Vista editable'):'Informe de Pizza Deprizza'}</span><div>{session.role==='editor'&&<button onClick={()=>setPreview(v=>!v)}>{preview?'Volver a edición':'Ver como cliente'}</button>}<button onClick={logout}>Cerrar sesión</button></div></div>{error&&<p role="alert">{error}</p>}{children}</AuthContext.Provider>
}
