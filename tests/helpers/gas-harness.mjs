import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash,createHmac,randomUUID} from 'node:crypto'
export function gasHarness() {
  const properties=new Map(),folders=new Map(),logs=[]
  const signed=bytes=>[...bytes].map(n=>n>127?n-256:n)
  const iterator=items=>{let i=0;return {hasNext:()=>i<items.length,next:()=>items[i++]}}
  class Blob {
    constructor(bytes,mime='text/plain',name=''){this.bytes=Buffer.from(bytes);this.mime=mime;this.name=name}
    getDataAsString(){return this.bytes.toString('utf8')}
    getBytes(){return signed(this.bytes)}
    getContentType(){return this.mime}
  }
  class File {
    constructor(name,blob){this.name=name;this.blob=blob}
    getBlob(){return this.blob}
    setContent(body){this.blob=new Blob(Buffer.from(body));return this}
  }
  class Folder {
    constructor(name){this.name=name;this.id=randomUUID();this.folders=[];this.files=[];folders.set(this.id,this)}
    getId(){return this.id}
    getUrl(){return `https://drive.google.com/drive/folders/${this.id}`}
    createFolder(name){const folder=new Folder(name);this.folders.push(folder);return folder}
    getFoldersByName(name){return iterator(this.folders.filter(f=>f.name===name))}
    getFilesByName(name){return iterator(this.files.filter(f=>f.name===name))}
    createFile(name,body,mime){const blob=name instanceof Blob?name:new Blob(Buffer.from(body),mime,name);const file=new File(blob.name||name,blob);this.files.push(file);return file}
  }
  let locked=false
  const context=vm.createContext({
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties.get(k)||null,setProperty:(k,v)=>properties.set(k,v)})},
    DriveApp:{createFolder:name=>new Folder(name),getFolderById:id=>{if(!folders.has(id))throw Error('Unknown folder');return folders.get(id)}},
    LockService:{getScriptLock:()=>({tryLock:()=>{if(locked)return false;locked=true;return true},hasLock:()=>locked,releaseLock:()=>{locked=false}})},
    Utilities:{getUuid:randomUUID,Charset:{UTF_8:'utf8'},DigestAlgorithm:{SHA_256:'sha256'},
      computeDigest:(alg,value)=>signed(createHash('sha256').update(typeof value==='string'?value:Buffer.from(value)).digest()),
      computeHmacSha256Signature:(value,secret)=>signed(createHmac('sha256',secret).update(value).digest()),
      base64Decode:value=>signed(Buffer.from(value,'base64')),base64Encode:value=>Buffer.from(value).toString('base64'),newBlob:(bytes,mime,name)=>new Blob(bytes,mime,name)},
    ContentService:{MimeType:{JSON:'application/json'},createTextOutput:body=>({body,setMimeType(){return this}})},
    MimeType:{PLAIN_TEXT:'text/plain'},Logger:{log:message=>logs.push(message)},
  })
  vm.runInContext(readFileSync(new URL('../../google-apps-script/Code.gs',import.meta.url),'utf8'),context)
  context.initializeStorage()
  const call=envelope=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(envelope)}}).body)
  const sign=(request,timestamp=Date.now())=>{const payload=JSON.stringify(request);return {payload,timestamp,signature:createHmac('sha256',properties.get('STORAGE_SECRET')).update(`${timestamp}\n${payload}`).digest('hex')}}
  const request=fields=>call(sign({namespace:'pizza-deprizza:v1',...fields}))
  return {context,properties,folders,logs,call,sign,request}
}
