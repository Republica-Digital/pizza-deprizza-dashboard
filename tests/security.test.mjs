import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import handler from '../api/index.js'
import {passwordRole,signSession,getSession} from '../server/auth.js'
import {validateDocument} from '../server/content.js'
process.env.ADMIN_PASSWORD='test-editor-only'
process.env.CLIENT_PASSWORD='test-client-only'
process.env.SESSION_SECRET='test-secret-with-at-least-32-characters-123456'
process.env.LOCAL_STORAGE='true'
test('sessions cannot be promoted by editing role or token; password rotation expires session',()=>{
 assert.equal(passwordRole('wrong'),null);assert.equal(passwordRole('test-client-only'),'client')
 const token=signSession('client')
 assert.deepEqual(getSession({headers:{cookie:`pizza_session=${token}`}}),{role:'client'})
 const [body,sig]=token.split('.')
 const changed=Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(body,'base64url')),role:'editor'})).toString('base64url')
 assert.equal(getSession({headers:{cookie:`pizza_session=${changed}.${sig}`}}),null)
 process.env.CLIENT_PASSWORD='new-password'
 assert.equal(getSession({headers:{cookie:`pizza_session=${token}`}}),null)
 process.env.CLIENT_PASSWORD='test-client-only'
})
test('rich content validates structure and rejects active image payloads',()=>{
 const b={id:'a',type:'paragraph',text:'<script>alert(1)</script>',color:'#ff0000',size:20}
 assert.equal(validateDocument({version:0,groups:{overview:{label:'Hallazgo',blocks:[b]}},recommendations:[]}).groups.overview.blocks[0].text,b.text)
 assert.throws(()=>validateDocument({version:0,groups:{overview:{label:'x',blocks:[{...b,type:'image',src:'data:image/svg+xml;base64,abc'}]}},recommendations:[]}))
 assert.throws(()=>validateDocument({version:0,groups:{'../../secret':{label:'x',blocks:[]}},recommendations:[]}))
})
test('API rejects anonymous reads, client writes, and cross-origin writes; saves survive another session and detect conflicts',async()=>{
 const origin='http://localhost:5173'
 const request=async(url,options={})=>{
   const req=Readable.from(options.body?[options.body]:[])
   req.url=url;req.method=options.method||'GET';req.headers={host:'localhost:5173',...Object.fromEntries(Object.entries(options.headers||{}).map(([k,v])=>[k.toLowerCase(),v]))}
   const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},end(body){this.body=body}}
   await handler(req,res)
   return {status:res.statusCode,json:async()=>JSON.parse(res.body)}
 }
 const notes=`${origin}/api?action=notes&month=2099-12`
 const client=`pizza_session=${signSession('client')}`,editor=`pizza_session=${signSession('editor')}`
 try {
  assert.equal((await request(notes)).status,401)
  assert.equal((await request(notes,{method:'PUT',headers:{Cookie:client,Origin:origin,'Content-Type':'application/json'},body:'{}'})).status,403)
  assert.equal((await request(notes,{method:'PUT',headers:{Cookie:editor,Origin:'https://attacker.invalid','Content-Type':'application/json'},body:'{}'})).status,403)
  const current=await (await request(notes,{headers:{Cookie:editor}})).json()
  const doc={...current.document,recommendations:[{id:'test',type:'paragraph',text:'Guardado de prueba',color:'#ffffff',size:16}]}
  const save=()=>request(notes,{method:'PUT',headers:{Cookie:editor,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(doc)})
  assert.equal((await save()).status,200)
  assert.equal((await save()).status,409)
  const viewed=await (await request(notes,{headers:{Cookie:client}})).json()
  assert.equal(viewed.document.recommendations[0].text,'Guardado de prueba')
  assert.equal(viewed.document.version,doc.version+1)
  const id='instagram:target-test'
  const target={anchor:'kpi-Alcance',ordinal:0,path:'div:nth-of-type(1) > span:nth-of-type(1)'}
  const created=await request(notes,{method:'PUT',headers:{Cookie:editor,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({...viewed.document,groups:{...viewed.document.groups,[id]:{label:'Prueba de elemento',target,blocks:[{id:'block',type:'paragraph',text:'Hallazgo',color:'#ffffff',size:16}]}}})})
  assert.equal(created.status,200)
  const createdDoc=(await created.json()).document
  assert.deepEqual(createdDoc.groups[id].target,target)
  const updated=await request(notes,{method:'PUT',headers:{Cookie:editor,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({...createdDoc,groups:{...createdDoc.groups,[id]:{...createdDoc.groups[id],label:'Hallazgo editado'}}})})
  assert.equal(updated.status,200)
  const updatedDoc=(await updated.json()).document
  assert.equal(updatedDoc.groups[id].label,'Hallazgo editado')
  const groups={...updatedDoc.groups};delete groups[id]
  assert.equal((await request(notes,{method:'PUT',headers:{Cookie:editor,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({...updatedDoc,groups})})).status,200)
  const afterDelete=await (await request(notes,{headers:{Cookie:client}})).json()
  assert.equal(afterDelete.document.groups[id],undefined)
 } finally {}
})
