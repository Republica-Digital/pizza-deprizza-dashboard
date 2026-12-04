import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizePizzaRow} from '../src/utils/pizzaSheet.js'
import {formatCompetitionPercent,calculateQuarterBenchmark,calculateRanking,calculateShareOfVoice,calculateBenchmarkVariation,getBrandAliases,COMPETITION_METRICS} from '../src/utils/competitionAnalytics.js'
const aliases=getBrandAliases('pizza-deprizza','Pizza Deprizza')
const row=(followers,net)=>normalizePizzaRow({año:2026,mes:'noviembre',competidor:'Pizza Deprizza',plataforma:'Facebook',seguidores:followers,crecimiento_pct:net},'competencia')
test('net community change uses the opening community and supports losses, zero and growth above 100%',()=>{
 assert.equal(row(1100,100).crecimiento_pct,.1)
 assert.equal(row(900,-100).crecimiento_pct,-.1)
 assert.equal(row(1000,0).crecimiento_pct,0)
 assert.equal(row(300,200).crecimiento_pct,2)
 assert.equal(formatCompetitionPercent(row(300,200).crecimiento_pct),'200.00%')
 assert.equal(row(100,100).crecimiento_pct,undefined)
 assert.equal(row(100,150).crecimiento_pct,undefined)
 assert.equal(row(1000,'').crecimiento_pct,undefined)
 assert.equal(row(1000,'10%').crecimiento_pct,.1)
 assert.equal(row(1100,100).nuevos_seguidores_netos,100)
})
test('fixed quarterly benchmark remains the arithmetic mean of brand and peers, excluding missing values',()=>{
 const base={red:'facebook',mes:'2026-08'}
 const rows=[{...base,competidor:'Pizza Deprizza',posts:40,interaccion:100,engagement_pct:.02,crecimiento_pct:.1},{...base,competidor:'Peer',posts:20,interaccion:300,engagement_pct:.04,crecimiento_pct:null}]
 const result=calculateQuarterBenchmark(rows,'facebook','2026-11')
 assert.equal(result.benchmark.posts,30);assert.equal(result.benchmark.interaccion,200)
 assert.equal(result.benchmark.engagement_pct,.03);assert.equal(result.benchmark.crecimiento_pct,.1)
 assert.equal(result.partial,true)
 assert.equal(calculateBenchmarkVariation(null,.1),null)
 assert.equal(calculateBenchmarkVariation(-.01,-.02),50)
 assert.equal(formatCompetitionPercent(null),'—')
})
test('ranking retains genuine zero, excludes missing and gives equal positions for ties',()=>{
 const rows=[10,10,0,null].map((value,index)=>({red:'facebook',mes:'2026-11',competidor:index===0?'Pizza Deprizza':`Peer ${index}`,interaccion:value}))
 const rank=calculateRanking(rows,'facebook','2026-11',COMPETITION_METRICS.find(m=>m.key==='interaccion'),aliases)
 assert.equal(rank.total,3);assert.deepEqual(rank.ranking.map(r=>r.position),[1,1,3])
 assert.equal(rank.ranking.at(-1).value,0)
})
test('participation denominator still includes brand plus peers of the selected month',()=>{
 const shares=calculateShareOfVoice([{competidor:'Pizza Deprizza',posts:40,interaccion:11491},{competidor:'Peer',posts:58,interaccion:9874}],aliases)
 assert.equal(shares.totalPosts,98);assert.equal(shares.totalInteraction,21365)
 assert.equal(shares.postsShare,40/98*100);assert.equal(shares.interactionShare,11491/21365*100)
})
