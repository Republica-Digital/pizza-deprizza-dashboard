import {test} from 'node:test'
import assert from 'node:assert/strict'
import {availablePlazas,filterPlaza,plazaSummary,ALL_PLAZAS} from '../src/utils/plazas.js'
import {projectionActual,buildReportData} from '../src/utils/reportData.js'
const campaigns=[
 {plataforma:'meta',mes:'2026-11',plaza:'Nuevo León',objetivo:'Alcance',resultado:1000,inversion:100,tipo_campana:'AON'},
 {plataforma:'meta',mes:'2026-11',plaza:'Coahuila',objetivo:'Alcance',resultado:2000,inversion:200,tipo_campana:'AON'},
 {plataforma:'facebook',mes:'2026-11',plaza:'Nuevo León',objetivo:'Alcance',resultado:8000,inversion:500,tipo_campana:'AON'},
 {plataforma:'meta',mes:'2026-10',plaza:'Nuevo León',objetivo:'Alcance',resultado:9000,inversion:900,tipo_campana:'AON'},
]
const projections=[
 {plataforma:'meta',mes:'2026-11',plaza:'Nuevo León',objetivo:'Alcance',meta:1200,proyeccion:1200,presupuesto:120},
 {plataforma:'meta',mes:'2026-11',plaza:'Coahuila',objetivo:'Alcance',meta:2200,proyeccion:2200,presupuesto:220},
]
test('plaza detail excludes other platforms, periods and plazas instead of repeating a global total',()=>{
 assert.deepEqual(projectionActual(projections[0],campaigns),{resultado:1000,inversion:100})
 assert.deepEqual(projectionActual(projections[1],campaigns),{resultado:2000,inversion:200})
 assert.deepEqual(projectionActual({...projections[0],plaza:'Sonora'},campaigns),{resultado:0,inversion:0})
})
test('all-plaza totals equal the sum of the selectable plazas and retain each objective',()=>{
 const monthly=campaigns.filter(c=>c.mes==='2026-11'&&c.plataforma==='meta')
 const options=availablePlazas(monthly,projections)
 assert.equal(options.length,2)
 const all=plazaSummary(monthly,projections,'meta',ALL_PLAZAS)
 const breakdown=options.map(p=>plazaSummary(monthly,projections,'meta',p.key))
 assert.equal(all.spend,breakdown.reduce((n,p)=>n+p.spend,0))
 assert.equal(all.budget,breakdown.reduce((n,p)=>n+p.budget,0))
 assert.equal(all.objectives[0].actual,3000)
 assert.equal(all.objectives[0].target,3400)
 assert.equal(filterPlaza(monthly,'nuevo leon').length,1)
})
test('PDF projection detail includes each plaza once with its own result',()=>{
 const data=buildReportData({selectedMonth:'2026-11',filteredData:{campanas:campaigns.filter(c=>c.mes==='2026-11'),proyecciones:projections}})
 const rows=data.sections.find(s=>s.key==='proyecciones').rows
 assert.equal(rows.length,2)
 assert.equal(rows[0][4],'1,000')
 assert.equal(rows[1][4],'2,000')
})
