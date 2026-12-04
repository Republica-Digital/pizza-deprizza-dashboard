import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {unlink} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'

test('real paid interface omits unary controls and repeated totals, retaining both grouping choices when meaningful',async()=>{
 const temporary=new URL(`./.paid-ui-${randomUUID()}.mjs`,import.meta.url)
 await build({entryPoints:[fileURLToPath(new URL('../src/components/ui/PaidMediaExplorer.jsx',import.meta.url))],outfile:fileURLToPath(temporary),bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},logLevel:'silent'})
 try{
  const {PaidMediaExplorer}=await import(temporary.href)
  const row={mes:'2026-11',plataforma:'facebook',objetivo:'Interacción',tipo_campana:'AON',plaza:'Audiencia conjunta',resultado:1234,inversion:100}
  const props={platform:'facebook',month:'2026-11',campaigns:[row]}
  const simple=renderToStaticMarkup(createElement(PaidMediaExplorer,props))
  assert(!simple.includes('Seleccionar objetivo'));assert(!simple.includes('Agrupar desglose por'));assert(!simple.includes('Desglose por'))
  assert(simple.includes('Audiencia conjunta'));assert.equal((simple.match(/<dt>Resultado<\/dt>/g)||[]).length,1)
  const cities=renderToStaticMarkup(createElement(PaidMediaExplorer,{...props,campaigns:[{...row,plaza:'Nuevo León'},{...row,plaza:'Coahuila'}]}))
  assert(cities.includes('Desglose por plaza'));assert(!cities.includes('Agrupar desglose por'))
  assert(cities.includes('Seleccionar plaza'))
  assert(cities.includes('aria-label="Datos de la selección"'))
  assert(cities.includes('aria-label="Comparativo por plaza"'))
  assert.equal((cities.match(/<dt>Resultado<\/dt>/g)||[]).length,1)
  assert(!cities.includes('class="paid-node"'))
  assert(cities.includes('Vista general'))
  assert(cities.includes('data-insight-anchor="paid-facebook-objective-interaccion"'))
  assert(cities.includes('value="result"'))
  const mixed=renderToStaticMarkup(createElement(PaidMediaExplorer,{...props,campaigns:[{...row,plaza:'Nuevo León'},{...row,plaza:'Coahuila'},{...row,tipo_campana:'Navidad'}]}))
  assert(mixed.includes('Agrupar desglose por'));assert(mixed.includes('aria-pressed="true">Tipo de campaña'))
  assert(mixed.includes('Desglose por tipo de campaña'))
  const multi=renderToStaticMarkup(createElement(PaidMediaExplorer,{...props,campaigns:[row,{...row,objetivo:'Alcance'}]}))
  assert(multi.includes('Seleccionar objetivo'))
  const empty=renderToStaticMarkup(createElement(PaidMediaExplorer,{...props,month:'2027-01'}))
  assert(empty.includes('Sin pauta registrada'))
 }finally{await unlink(temporary)}
})
