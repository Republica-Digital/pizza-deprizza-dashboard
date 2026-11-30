import {readFile,writeFile,mkdir,rename} from 'node:fs/promises'
import {createHash,randomUUID} from 'node:crypto'
import {emptyDocument} from './content.js'
import {driveRequest} from './drive.js'
import {imageData,imageURL} from './images.js'
const local=()=>process.env.NODE_ENV!=='production' && process.env.LOCAL_STORAGE==='true' && !process.env.VERCEL
const path=month=>new URL(`../.local-data/${month}.json`,import.meta.url)
let queue=Promise.resolve()
function serialized(fn) {const work=queue.then(fn);queue=work.catch(()=>{});return work}
export async function loadDocument(month) {
  if(!local()) return (await driveRequest('load',{month})).document
  try{return JSON.parse(await readFile(path(month),'utf8'))}catch(e){if(e.code==='ENOENT')return emptyDocument();throw e}
}
export async function saveDocument(month,doc) {
  if(!local()) {
    try{return (await driveRequest('save',{month,document:doc})).document}
    catch(e){if(e.status===409)return null;throw e}
  }
  return serialized(async()=>{
    const old=await loadDocument(month)
    if(old.version!==doc.version)return null
    const next={...doc,version:doc.version+1,updatedAt:new Date().toISOString()}
    await mkdir(new URL('../.local-data/',import.meta.url),{recursive:true})
    const tmp=new URL(`../.local-data/${month}-${randomUUID()}.tmp`,import.meta.url)
    await writeFile(tmp,JSON.stringify(next));await rename(tmp,path(month));return next
  })
}
export async function uploadImage(month,src) {
  const image=imageData(src)
  if(!local()) await driveRequest('uploadImage',{month,id:image.id,mime:image.mime,base64:image.base64})
  else {
    const dir=new URL(`../.local-data/images/${month}/`,import.meta.url)
    await mkdir(dir,{recursive:true})
    await writeFile(new URL(`${image.id}.json`,dir),JSON.stringify({mime:image.mime,base64:image.base64}))
  }
  return {src:imageURL(month,image.id)}
}
export async function loadImage(month,id) {
  if(!local())return driveRequest('loadImage',{month,id})
  try{return JSON.parse(await readFile(new URL(`../.local-data/images/${month}/${id}.json`,import.meta.url),'utf8'))}
  catch(e){if(e.code==='ENOENT')throw Object.assign(new Error('Imagen no encontrada'),{status:404});throw e}
}
const attempts=new Map()
export async function checkLoginLimit(ip) {
  const id=createHash('sha256').update(ip).digest('hex').slice(0,24)
  if(!local())return (await driveRequest('loginLimit',{id})).allowed===true
  const now=Date.now()
  for(const [key,value] of attempts)if(value.until<now)attempts.delete(key)
  if(!attempts.has(id))attempts.set(id,{count:0,until:now+900000})
  return ++attempts.get(id).count<=10
}
