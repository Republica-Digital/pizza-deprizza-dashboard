import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
try {
 const env=await readFile(new URL('../.env',import.meta.url),'utf8')
 for(const line of env.split(/\r?\n/)) {const m=line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^(['"])(.*)\1$/,'$2')}
} catch(e) {if(e.code!=='ENOENT')throw e}
const {default:handler}=await import('../api/index.js')
const {createServer:createViteServer}=await import('vite')
const vite=await createViteServer({server:{middlewareMode:true},appType:'spa'})
const server=createServer((req,res)=>{
 if(req.url.startsWith('/api?') || req.url==='/api')return handler(req,res)
 vite.middlewares(req,res)
})
server.listen(5173,'127.0.0.1',()=>console.log('Pizza Deprizza: http://127.0.0.1:5173'))
