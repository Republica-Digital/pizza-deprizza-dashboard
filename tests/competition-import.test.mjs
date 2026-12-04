import {test} from 'node:test'
import assert from 'node:assert/strict'
import Papa from 'papaparse'
import {normalizePizzaRow,monthOf,date} from '../src/utils/pizzaSheet.js'
import {calculateRanking,getBrandAliases,COMPETITION_METRICS} from '../src/utils/competitionAnalytics.js'
import {build} from 'esbuild'
import {unlink} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {StaticRouter} from 'react-router-dom/server.js'

const values=[['año','mes','competidor','plataforma','seguidores','crecimiento_pct','posts','engagement_pct','Interacción'],
 [2026,'30/11/2026','Pizza Deprizza','Facebook',185881,'0.10%',40,'0.21%',11491],
 [2026,'30/11/2026','PizzaDePrizza','Instagram',42196,'0.33%',39,'1.44%',18186],
 [2026,'30/11/2026','Pizza Deprizza','Tiktok',98000,'-0.31%',1,'0.01%',304]]
const rows=Papa.parse(Papa.unparse(values),{header:true,skipEmptyLines:'greedy'}).data.map(row=>normalizePizzaRow(row,'competencia')).filter(row=>row.mes)

test('native dates in the mes column survive CSV normalization and reach each competition ranking',()=>{
 assert.equal(rows.length,3)
 for(const platform of ['facebook','instagram','tiktok']){
  const row=rows.find(row=>row.red===platform)
  assert.equal(row.mes,'2026-11');assert.equal(row.fecha,'2026-11-30')
  const ranking=calculateRanking(rows,platform,'2026-11',COMPETITION_METRICS[0],getBrandAliases('pizza-deprizza','Pizza Deprizza'))
  assert.equal(ranking.total,1);assert.equal(ranking.brandRow.seguidores,row.seguidores)
 }
 assert.equal(rows[0].interaccion,11491);assert.equal(rows[1].engagement_pct,.0144)
 assert.equal(calculateRanking(rows,'facebook','2026-10',COMPETITION_METRICS[0],new Set()).total,0)
})
test('formatted and serial month dates coexist with named, numeric and canonical months',()=>{
 assert.equal(monthOf({ano:2026,mes:'30/11/2026'}),'2026-11')
 assert.equal(monthOf({ano:2026,mes:46356}),'2026-11')
 assert.equal(date(46356),'2026-11-30')
 assert.equal(monthOf({ano:2026,mes:'noviembre'}),'2026-11')
 assert.equal(monthOf({ano:2026,mes:11}),'2026-11')
 assert.equal(monthOf({mes:'2026-11'}),'2026-11')
 assert.equal(monthOf({mes:'texto inválido'}),null)
})
test('the production competition views render the imported brand on all three platforms',async()=>{
 const temporary=new URL(`./.competition-${randomUUID()}.mjs`,import.meta.url)
 await build({entryPoints:[fileURLToPath(new URL('../src/components/sections/CompetenciaSection.jsx',import.meta.url))],outfile:fileURLToPath(temporary),bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},logLevel:'silent'})
 try{
  const {CompetenciaSection}=await import(temporary.href)
  for(const platform of ['facebook','instagram','tiktok']){
   const html=renderToStaticMarkup(createElement(StaticRouter,{location:`/dashboard/pizza-deprizza/${platform}/competencia`},createElement(CompetenciaSection,{platform,allData:rows,selectedMonth:'2026-11',brandId:'pizza-deprizza',brandConfig:{nombre:'Pizza Deprizza'}})))
   assert(!html.includes('Sin datos de competencia'))
   assert(html.includes(rows.find(row=>row.red===platform).competidor))
   assert(html.indexOf('Panorama del mes')<html.indexOf('Ranking competitivo'))
   assert.equal((html.match(/class="competition-stat"/g)||[]).length,6)
   assert(html.includes('value="interaccion" selected=""'))
   assert.equal((html.match(/<details\b/g)||[]).length,2)
   assert(!/<details[^>]*\bopen/.test(html))
   assert(!html.includes('recharts-wrapper'))
  }
 }finally{await unlink(temporary)}
})
