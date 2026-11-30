import {createContext,useContext,useEffect,useRef,useState,useCallback,useMemo} from 'react'
import {createPortal} from 'react-dom'
import {useLocation} from 'react-router-dom'
import {Lightbulb} from 'lucide-react'
import {api,useAuth} from './Auth'
import {BlockEditor,RichBlocks,newBlock} from './RichBlocks'
import {ElementPicker,AnchoredPins} from './ElementInsights'
import {describeInsightTarget,insightElementLabel} from '../../utils/insightTargets.js'
const Context=createContext(null)
const slug=s=>String(s||'seccion').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,110)
export function InsightsProvider({month,children}) {
  const {canEdit}=useAuth(),[doc,setDoc]=useState(null),[error,setError]=useState(''),[saving,setSaving]=useState(false)
  const generation=useRef(0)
  const refresh=async()=>{
    const g=++generation.current;setDoc(null);setError('')
    if(!month)return
    try{const d=await api(`action=notes&month=${month}`);if(g===generation.current)setDoc(d.document)}catch(e){if(g===generation.current)setError(e.message)}
  }
  useEffect(()=>{refresh();return()=>{generation.current++}},[month])
  const save=async change=>{
    if(!canEdit||!doc||saving) throw new Error('No es posible guardar en este momento')
    setSaving(true);setError('')
    try{const d=await api(`action=notes&month=${month}`,{method:'PUT',body:JSON.stringify({...doc,...change})});setDoc(d.document)}catch(e){setError(e.message);throw e}finally{setSaving(false)}
  }
  return <Context.Provider value={{doc,save,saving,canEdit,month,error}}>{error&&<div className="notes-alert" role="alert">{error}<button onClick={refresh}>Recargar hallazgos</button></div>}{children}</Context.Provider>
}
function Dialog({title,onClose,children}) {
  const ref=useRef(null),close=useRef(onClose);close.current=onClose
  useEffect(()=>{const previous=document.activeElement;const el=ref.current;el.showModal();const cancel=e=>{e.preventDefault();close.current()};el.addEventListener('cancel',cancel);return()=>{el.removeEventListener('cancel',cancel);el.close();previous?.focus()}},[])
  return createPortal(<dialog data-insight-ui ref={ref} className="insight-dialog"><header><h2>{title}</h2><button autoFocus aria-label="Cerrar hallazgos" onClick={onClose}>Cerrar</button></header>{children}</dialog>,document.body)
}
export function InsightPin({anchor,label}) {
  const ctx=useContext(Context),{pathname}=useLocation(),[open,setOpen]=useState(false)
  if(!ctx?.doc||!ctx.month)return null
  const id=`${pathname.split('/').slice(3).join('/')}:${slug(anchor||label)}`
  const group=ctx.doc.groups[id]
  if(!ctx.canEdit&&!group?.blocks?.length)return null
  return <><button type="button" className={`insight-pin ${group?.blocks.length?'has-notes':''}`} title={`${ctx.canEdit?'Editar':'Ver'} hallazgos: ${label}`} aria-label={`${ctx.canEdit?'Editar':'Ver'} hallazgos: ${label}`} onClick={()=>setOpen(true)}><Lightbulb size={18}/>{group?.blocks.length>0&&<span className="sr-only">Con hallazgos</span>}</button>{open&&<NoteDialog key={`${ctx.month}:${id}`} id={id} label={label} onClose={()=>setOpen(false)}/>}</>
}
function NoteDialog({id,label,target,onClose}) {
  const {doc,save,saving,canEdit,month}=useContext(Context),[blocks,setBlocks]=useState(()=>structuredClone(doc.groups[id]?.blocks?.length ? doc.groups[id].blocks : [newBlock()])),[error,setError]=useState(''),[dirty,setDirty]=useState(false),[uploadBusy,setUploadBusy]=useState(false)
  const [title,setTitle]=useState(doc.groups[id]?.label || label)
  const close=()=>{if(uploadBusy){setError('Espera a que termine de subir la imagen.');return}if(!dirty||confirm('Hay cambios sin guardar. ¿Descartarlos?'))onClose()}
  const persist=async()=>{setError('');try{const groups={...doc.groups};if(blocks.length)groups[id]={...doc.groups[id],label:title.trim() || label,blocks,...(target?{target}:{})};else delete groups[id];await save({groups});setDirty(false);onClose()}catch(e){setError(e.message)}}
  const remove=async()=>{
    if(!confirm('¿Eliminar este punto y todos sus hallazgos?'))return
    setError('')
    try{const groups={...doc.groups};delete groups[id];await save({groups});setDirty(false);onClose()}catch(e){setError(e.message)}
  }
  useEffect(()=>{if(!dirty)return;const fn=e=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',fn);return()=>window.removeEventListener('beforeunload',fn)},[dirty])
  return <Dialog title={title} onClose={close}>{canEdit?<><label className="insight-title-label">Nombre del punto de hallazgos<input maxLength={150} value={title} onChange={e=>{setTitle(e.target.value);setDirty(true)}} /></label><BlockEditor blocks={blocks} month={month} onBusyChange={setUploadBusy} onChange={b=>{setBlocks(b);setDirty(true)}}/>{error&&<p role="alert">{error}</p>}<footer><button disabled={saving||uploadBusy} onClick={persist}>{saving?'Guardando…':'Guardar hallazgos'}</button><button disabled={saving||uploadBusy} onClick={close}>Cancelar</button>{doc.groups[id]&&<button className="delete-insight" disabled={saving||uploadBusy} onClick={remove}>Eliminar hallazgo</button>}</footer></>:<RichBlocks blocks={doc.groups[id]?.blocks || []}/>}</Dialog>
}
export function PageInsights() {
  const ctx=useContext(Context),{pathname}=useLocation(),[picking,setPicking]=useState(false),[active,setActive]=useState(null),[missing,setMissing]=useState([]),[error,setError]=useState('')
  const page=pathname.split('/').slice(3).join('/')
  const groups=useMemo(()=>Object.entries(ctx?.doc?.groups || {}).filter(([id,g])=>id.startsWith(page+':')&&g.target&&(ctx.canEdit||g.blocks.length)),[ctx?.doc?.groups,ctx?.canEdit,page])
  const reportMissing=useCallback(ids=>setMissing(prev=>prev.join('|')===ids.join('|')?prev:ids),[])
  const cancel=useCallback(()=>setPicking(false),[])
  const open=useCallback(id=>{const group=ctx?.doc?.groups[id];if(group)setActive({id,label:group.label})},[ctx?.doc])
  const select=useCallback((root,element)=>{
    try {
      const target=describeInsightTarget(root,element)
      if(!target)return
      const existing=groups.find(([,g])=>JSON.stringify(g.target)===JSON.stringify(target))
      setPicking(false)
      setActive(existing?{id:existing[0],label:existing[1].label}:{id:`${page}:target-${crypto.randomUUID()}`,label:insightElementLabel(element),target})
    } catch {setError('Selecciona un elemento más específico para agregar el hallazgo.')}
  },[groups,page])
  if(!ctx?.doc)return null
  const legacy=Object.entries(ctx.doc.groups).filter(([id,g])=>id.startsWith(page+':custom-')&&!g.target&&(ctx.canEdit||g.blocks.length))
  return <>
    <div data-insight-ui className="page-insights">
      {ctx.canEdit&&<button type="button" className="add-insight" disabled={!ctx.month||ctx.saving||picking} onClick={()=>{setError('');setPicking(true)}}><Lightbulb size={18}/>Agregar hallazgo</button>}
      {legacy.map(([id,g])=><CustomPin key={id} id={id} label={g.label}/>)}
      {groups.filter(([id])=>missing.includes(id)).map(([id,g])=><button type="button" key={id} className="custom-pin" onClick={()=>open(id)} title="El elemento no está visible en esta vista"><Lightbulb size={18}/>{g.label}</button>)}
      {error&&<p role="alert">{error}</p>}
    </div>
    <AnchoredPins groups={groups} canEdit={ctx.canEdit} onOpen={open} onMissing={reportMissing}/>
    {picking&&ctx.canEdit&&<ElementPicker onSelect={select} onCancel={cancel}/>}
    {active&&<NoteDialog key={`${ctx.month}:${active.id}`} {...active} onClose={()=>setActive(null)}/>}
  </>
}
function CustomPin({id,label}) {
  const {doc,canEdit}=useContext(Context),[open,setOpen]=useState(false)
  if(!canEdit&&!doc.groups[id]?.blocks.length)return null
  return <><button className="custom-pin" onClick={()=>setOpen(true)}><Lightbulb size={18}/>{label}</button>{open&&<NoteDialog id={id} label={label} onClose={()=>setOpen(false)}/>}</>
}
export function Recommendations() {
  const ctx=useContext(Context),[editing,setEditing]=useState(false),[blocks,setBlocks]=useState([]),[error,setError]=useState(''),[uploadBusy,setUploadBusy]=useState(false)
  if(!ctx?.month)return <p>Selecciona un mes para consultar los aprendizajes y recomendaciones.</p>
  if(!ctx.doc)return <p>{ctx.error?'No se pudieron cargar los comentarios.':'Cargando aprendizajes y recomendaciones…'}</p>
  const start=()=>{setBlocks(structuredClone(ctx.doc.recommendations));setEditing(true)}
  const save=async()=>{try{await ctx.save({recommendations:blocks});setEditing(false);setError('')}catch(e){setError(e.message)}}
  return <section className="recommendations glass-card rounded-2xl p-6"><h1 className="text-2xl font-bold mb-4">Aprendizajes y recomendaciones</h1>{ctx.canEdit&&!editing&&<button onClick={start}>Editar comentarios</button>}{editing&&ctx.canEdit?<><BlockEditor addLabel="Agregar aprendizaje o recomendación" blocks={blocks} month={ctx.month} onBusyChange={setUploadBusy} onChange={setBlocks}/>{error&&<p role="alert">{error}</p>}<footer><button disabled={ctx.saving||uploadBusy} onClick={save}>{ctx.saving?'Guardando…':'Guardar comentarios'}</button><button disabled={ctx.saving||uploadBusy} onClick={()=>{if(confirm('¿Descartar los cambios sin guardar?'))setEditing(false)}}>Cancelar</button></footer></>:ctx.doc.recommendations.length?<RichBlocks blocks={ctx.doc.recommendations}/>:<p className="text-white/60 mt-4">Todavía no hay comentarios guardados para este periodo.</p>}</section>
}
