import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile,unlink} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {transformWithEsbuild} from 'vite'

test('the real plaza interface switches from general totals to the selected plaza totals',async()=>{
 const sourceURL=new URL('../src/components/ui/PlazaBreakdown.jsx',import.meta.url)
 const compiled=await transformWithEsbuild(await readFile(sourceURL,'utf8'),sourceURL.pathname,{loader:'jsx',jsx:'automatic'})
 const temporary=new URL(`../src/components/ui/.plaza-${randomUUID()}.mjs`,import.meta.url)
 await writeFile(temporary,compiled.code)
 try{
  const {PlazaBreakdown}=await import(temporary.href)
  const campaigns=[{plataforma:'meta',plaza:'Nuevo León',objetivo:'Alcance',resultado:1000,inversion:100},{plataforma:'meta',plaza:'Coahuila',objetivo:'Alcance',resultado:2000,inversion:200}]
  const projections=campaigns.map(c=>({...c,presupuesto:c.inversion*2,proyeccion:c.resultado*2}))
  const props={campaigns,projections,platform:'meta',options:[{key:'nuevo leon',label:'Nuevo León'},{key:'coahuila',label:'Coahuila'}],onSelect(){}}
  const all=renderToStaticMarkup(createElement(PlazaBreakdown,{...props,selected:'__all__'}))
  const city=renderToStaticMarkup(createElement(PlazaBreakdown,{...props,selected:'coahuila'}))
  assert(all.includes('$300'));assert(all.includes('3K'))
  assert(city.includes('$200'));assert(city.includes('2K'))
  assert(!city.includes('$300'))
  assert(/aria-pressed="true"[^>]*>Coahuila/.test(city))
 }finally{await unlink(temporary)}
})
