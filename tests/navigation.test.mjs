import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile,unlink} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {StaticRouter} from 'react-router-dom/server.js'
import {transformWithEsbuild} from 'vite'

test('the real platform subnavigation keeps every subsection under the single brand route',async()=>{
 const sourceURL=new URL('../src/components/ui/PlatformSubnav.jsx',import.meta.url)
 const source=await readFile(sourceURL,'utf8')
 const compiled=await transformWithEsbuild(source,sourceURL.pathname,{loader:'jsx',jsx:'automatic'})
 const temporary=new URL(`./.navigation-${randomUUID()}.mjs`,import.meta.url)
 await writeFile(temporary,compiled.code)
 try{
  const {PlatformSubnav}=await import(temporary.href)
  for(const platform of ['facebook','instagram','tiktok']){
   const html=renderToStaticMarkup(createElement(StaticRouter,{location:`/dashboard/pizza-deprizza/${platform}`},createElement(PlatformSubnav,{platform})))
   const links=[...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1])
   assert.deepEqual(links,['','/paid-media','/top-post','/competencia'].map(suffix=>`/dashboard/pizza-deprizza/${platform}${suffix}`))
   assert(!html.includes('/undefined/'))
  }
 }finally{await unlink(temporary)}
})
