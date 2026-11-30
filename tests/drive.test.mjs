import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {gasHarness} from './helpers/gas-harness.mjs'
import {driveRequest} from '../server/drive.js'
import {imageData,imageURL} from '../server/images.js'
import {validateDocument} from '../server/content.js'
import {signSession} from '../server/auth.js'
import handler from '../api/index.js'
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGJ0AAAAASUVORK5CYII='
const doc=()=>({version:0,groups:{overview:{label:'Hallazgo',blocks:[{id:'one',type:'paragraph',text:'Contenido compartido',color:'#ffffff',size:16}]}},recommendations:[]})
test('Apps Script setup is idempotent, keeps secrets out of logs and rejects forged or expired requests',()=>{
  const gas=gasHarness(),id=gas.properties.get('DRIVE_FOLDER_ID'),secret=gas.properties.get('STORAGE_SECRET')
  gas.context.initializeStorage()
  assert.equal(gas.properties.get('DRIVE_FOLDER_ID'),id);assert.equal(gas.properties.get('STORAGE_SECRET'),secret)
  assert(!gas.logs.join('').includes(secret));assert(secret.length>=32)
  const envelope=gas.sign({namespace:'pizza-deprizza:v1',action:'load',month:'2026-11'})
  assert.equal(gas.call({...envelope,payload:envelope.payload+' '}).status,403)
  assert.equal(gas.call(gas.sign({namespace:'pizza-deprizza:v1',action:'health'},Date.now()-180000)).status,403)
  assert.equal(gas.request({action:'health'}).ok,true)
  assert.equal(gas.request({action:'load',month:'../../folder'}).status,400)
})
test('Drive stores binary images separately, reuses duplicates and protects document versions and month boundaries',()=>{
  const gas=gasHarness(),image=imageData(png),month='2026-11'
  const d=doc();d.groups.overview.blocks.push({id:'image',type:'image',text:'Pizza',src:imageURL(month,image.id),color:'#ffffff',size:16})
  assert.equal(gas.request({action:'save',month,document:d}).status,400)
  const upload={action:'uploadImage',month,id:image.id,mime:image.mime,base64:image.base64}
  assert.equal(gas.request(upload).ok,true);assert.equal(gas.request(upload).ok,true)
  assert.equal(gas.request({action:'save',month,document:validateDocument(d,month)}).document.version,1)
  assert.equal(gas.request({action:'save',month,document:d}).status,409)
  assert.equal(gas.request({action:'load',month}).document.groups.overview.blocks[0].text,'Contenido compartido')
  assert.equal(gas.request({action:'loadImage',month,id:image.id}).base64,image.base64)
  assert.equal(gas.request({action:'loadImage',month:'2026-12',id:image.id}).status,404)
  const files=[...gas.folders.values()].flatMap(f=>f.files)
  assert.equal(files.filter(f=>f.name===image.id).length,1)
  assert(!files.find(f=>f.name==='hallazgos.json').getBlob().getDataAsString().includes(image.base64))
  assert.throws(()=>validateDocument(d,'2026-12'))
})
test('login throttling uses durable Drive state and caps ten attempts per address',()=>{
  const gas=gasHarness(),id='a'.repeat(24)
  for(let i=0;i<10;i++)assert.equal(gas.request({action:'loginLimit',id}).allowed,true)
  assert.equal(gas.request({action:'loginLimit',id}).allowed,false)
  assert([...gas.folders.values()].some(folder=>folder.files.some(f=>f.name==='intentos-acceso.json')))
})
test('production API calls the real Apps Script code through signed requests and keeps image reads private',async()=>{
  const gas=gasHarness(),original=globalThis.fetch
  process.env.LOCAL_STORAGE='false';process.env.GOOGLE_STORAGE_URL='https://script.google.com/macros/s/TEST/exec';process.env.GOOGLE_STORAGE_SECRET=gas.properties.get('STORAGE_SECRET')
  process.env.ADMIN_PASSWORD='editor-test';process.env.CLIENT_PASSWORD='client-test';process.env.SESSION_SECRET='session-secret-with-at-least-32-characters'
  globalThis.fetch=async(url,options)=>({ok:true,json:async()=>gas.call(JSON.parse(options.body))})
  const origin='http://localhost:5173',editor=`pizza_session=${signSession('editor')}`,client=`pizza_session=${signSession('client')}`
  const request=async(action,method='GET',cookie=editor,body)=>{
    const req=Readable.from(body?[JSON.stringify(body)]:[])
    req.url=`/api?${action}`;req.method=method;req.headers={host:'localhost:5173',origin,'content-type':'application/json',cookie}
    const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},end(body){this.body=body}}
    await handler(req,res);return res
  }
  try {
    let response=await request('action=image&month=2026-11','POST',client,{src:png});assert.equal(response.statusCode,403)
    response=await request('action=image&month=2026-11','POST',editor,{src:png});assert.equal(response.statusCode,200)
    const src=JSON.parse(response.body).src
    response=await request(src.slice(5),'GET','');assert.equal(response.statusCode,401)
    response=await request(src.slice(5),'GET',client);assert.equal(response.statusCode,200);assert.equal(response.headers['Content-Type'],'image/png');assert(Buffer.isBuffer(response.body))
    const d=doc();d.groups.overview.blocks.push({id:'img',type:'image',text:'',src,color:'#ffffff',size:16})
    response=await request('action=notes&month=2026-11','PUT',editor,d);assert.equal(response.statusCode,200)
    response=await request('action=notes&month=2026-11','GET',client);assert.equal(JSON.parse(response.body).document.groups.overview.blocks[1].src,src)
    response=await request('action=notes&month=2026-11','PUT',client,d);assert.equal(response.statusCode,403)
    await assert.rejects(()=>driveRequest('load',{month:'2026-11',namespace:'invalid/path'}),{status:400})
    process.env.GOOGLE_STORAGE_SECRET='different-secret-with-at-least-32-chars'
    await assert.rejects(()=>driveRequest('load',{month:'2026-11'}),{status:403})
  } finally {globalThis.fetch=original;process.env.LOCAL_STORAGE='true'}
})
test('production never silently falls back to local storage without configured Google credentials',async()=>{
  const previous=process.env.GOOGLE_STORAGE_URL;delete process.env.GOOGLE_STORAGE_URL
  try{await assert.rejects(()=>driveRequest('health'),{status:503})}finally{if(previous)process.env.GOOGLE_STORAGE_URL=previous}
  assert.throws(()=>imageData('data:image/png;base64,YmFk'),{status:400})
  assert.throws(()=>imageData(`data:image/png;base64,${Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(2000000)]).toString('base64')}`),{status:400})
})
