import {useEffect,useState} from 'react'
import {Lightbulb,Target,Plus,Pencil} from 'lucide-react'
import {BlockEditor,RichBlocks,newBlock} from './RichBlocks'
import {recommendationGroups,mergeRecommendationGroup} from '../../utils/recommendationGroups.js'

const CONFIG={
  learning:{title:'Aprendizajes',item:'aprendizaje',add:'Agregar aprendizaje',subtitle:'Lo que aprendimos de los resultados',icon:Lightbulb},
  recommendation:{title:'Recomendaciones',item:'recomendación',add:'Agregar recomendación',subtitle:'Acciones para el siguiente periodo',icon:Target},
}

function RecommendationColumn({category,blocks,document,canEdit,month,saving,save}) {
  const config=CONFIG[category],Icon=config.icon
  const [editing,setEditing]=useState(false),[draft,setDraft]=useState([]),[dirty,setDirty]=useState(false)
  const [uploadBusy,setUploadBusy]=useState(false),[error,setError]=useState('')
  const available=50-(document.recommendations.length-blocks.length)
  useEffect(()=>{
    if(!editing||!dirty)return
    const warn=event=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return()=>window.removeEventListener('beforeunload',warn)
  },[editing,dirty])
  const start=add=>{
    const next=structuredClone(blocks)
    if(add)next.push({...newBlock(),findingId:crypto.randomUUID(),findingTitle:'',findingCategory:category})
    setDraft(next);setDirty(add);setError('');setEditing(true)
  }
  const persist=async()=>{
    setError('')
    if(draft.length>available){setError('El contenido de ambas columnas supera el límite. Reduce algunos textos o imágenes antes de guardar.');return}
    try{await save({recommendations:mergeRecommendationGroup(document.recommendations,category,draft)});setEditing(false);setDirty(false)}catch(cause){setError(cause.message)}
  }
  const cancel=()=>{if(!dirty||confirm('¿Descartar los cambios sin guardar en esta columna?')){setEditing(false);setDirty(false);setError('')}}
  return <section className={`recommendation-column recommendation-${category}`} aria-labelledby={`heading-${category}`}>
    <header className="recommendation-column-heading">
      <span className="recommendation-column-icon"><Icon size={22}/></span>
      <div><h2 id={`heading-${category}`}>{config.title}</h2><p>{config.subtitle}</p></div>
    </header>
    {canEdit&&!editing&&<div className="recommendation-column-controls">
      <button type="button" className="recommendation-add" disabled={saving||blocks.length>=available} onClick={()=>start(true)}><Plus size={16}/>{config.add}</button>
      {blocks.length>0&&<button type="button" disabled={saving} onClick={()=>start(false)}><Pencil size={15}/>Editar {config.title.toLowerCase()}</button>}
    </div>}
    {editing&&canEdit?<>
      <BlockEditor blocks={draft} maxBlocks={available} itemLabel={config.item} addLabel={config.add} month={month} onBusyChange={setUploadBusy} onChange={next=>{setDraft(next);setDirty(true)}}/>
      {error&&<p role="alert">{error}</p>}
      <footer className="recommendation-column-actions"><button type="button" disabled={saving||uploadBusy} onClick={persist}>{saving?'Guardando…':`Guardar ${config.title.toLowerCase()}`}</button><button type="button" disabled={saving||uploadBusy} onClick={cancel}>Cancelar</button></footer>
    </>:blocks.length>0?<RichBlocks blocks={blocks} itemLabel={config.item}/>:<div className="recommendation-empty"><Icon size={28}/><p>Todavía no hay {config.title.toLowerCase()} para este periodo.</p></div>}
  </section>
}

export function RecommendationColumns({document,canEdit,month,saving,save}) {
  const groups=recommendationGroups(document.recommendations)
  return <section className="recommendations recommendations-layout">
    <div className="recommendations-page-heading"><h1>Aprendizajes y recomendaciones</h1><p>Conclusiones del periodo y próximos pasos.</p></div>
    <div className="recommendation-columns">{Object.keys(CONFIG).map(category=><RecommendationColumn key={`${month}:${category}`} category={category} blocks={groups[category]} document={document} canEdit={canEdit} month={month} saving={saving} save={save}/>)}</div>
  </section>
}
