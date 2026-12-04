import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizePizzaRow} from '../src/utils/pizzaSheet.js'
import {buildPaidMediaModel,buildPaidBreakdown,paidTotals,paidPlace} from '../src/utils/paidMediaHierarchy.js'
import {projectionActual} from '../src/utils/reportData.js'

const base = {plataforma:'facebook',mes:'2026-11',objetivo:'Interacción',tipo_campana:'AON',plaza:'Nuevo León'}
const actual = overrides => ({...base,resultado:100,inversion:40,...overrides})
const goal = overrides => ({...base,proyeccion:200,presupuesto:80,...overrides})
const model = (campaigns,projections=[]) => buildPaidMediaModel({campaigns,projections,platform:'facebook',month:'2026-11'})

test('moved native projection header is read by name, accents and spaces, never column position',()=>{
 const headers=['año','mes','fecha','Medio','tipo_campaña','objetivo','plaza','CPR','presupuesto','Resultados','Alcance','Impresiones','RTR%']
 const values=['2026','noviembre','30/11/2026','Facebook','Navideña','Interacción','Nuevo León','$0.40','$5,000','12,500','500,000','750,000','3%']
 const pairs=headers.map((header,i)=>[header,values[i]])
 const row=normalizePizzaRow(Object.fromEntries(pairs),'proyecciones')
 assert.equal(row.tipo_campana,'Navideña');assert.equal(row.mes,'2026-11');assert.equal(row.plataforma,'facebook')
 assert.equal(row.proyeccion,12500);assert.equal(row.presupuesto,5000);assert.equal(row.cpr_meta,.4)
 const shuffled=normalizePizzaRow(Object.fromEntries(pairs.toReversed()),'proyecciones')
 for(const field of ['tipo_campana','mes','plataforma','objetivo','plaza','proyeccion','presupuesto','cpr_meta']) assert.equal(shuffled[field],row[field])
})

test('all four platforms strictly isolate periods, objectives and real and planned efforts',()=>{
 for(const platform of ['facebook','instagram','meta','tiktok']){
  const m=buildPaidMediaModel({platform,month:'2026-11',campaigns:[actual({plataforma:platform}),actual({plataforma:platform,objetivo:'Alcance',resultado:1000,inversion:20}),actual({plataforma:platform,mes:'2026-10',inversion:900}),actual({plataforma:'other',inversion:900})],projections:[goal({plataforma:platform}),goal({plataforma:platform,tipo_campana:'Navidad',objetivo:'Visitas al perfil'})]})
  assert.equal(m.spend,60);assert.equal(m.budget,160);assert.equal(m.objectives.length,3)
  assert.equal(m.objectives.find(row=>row.key==='interaccion').result,100)
  assert.equal(m.objectives.find(row=>row.key==='visitas al perfil').result,null)
 }
 assert.equal(buildPaidMediaModel({campaigns:[actual({})],platform:'facebook',month:null}).objectives.length,0)
})

test('one objective, one type and one audience has no redundant breakdown',()=>{
 const objective=model([actual({plaza:'Audiencia conjunta'})],[goal({plaza:'Audiencia conjunta'})]).objectives[0]
 assert.deepEqual(buildPaidBreakdown(objective),[])
 assert.equal(objective.types[0].label,'AON');assert.equal(objective.places[0].label,'Audiencia conjunta')
})

test('one type distributed across plazas skips the unary type level',()=>{
 const objective=model([actual({}),actual({plaza:'Coahuila',resultado:300})],[goal({}),goal({plaza:'Coahuila'})]).objectives[0]
 const nodes=buildPaidBreakdown(objective)
 assert.equal(nodes.length,2);assert(nodes.every(node=>node.dimension==='place' && node.children.length===0))
 assert.equal(nodes.reduce((total,node)=>total+node.result,0),objective.result)
 assert.equal(nodes.reduce((total,node)=>total+node.budget,0),objective.budget)
})

test('two types with a single joint audience split only by type',()=>{
 const objective=model([actual({plaza:'Audiencia conjunta'}),actual({tipo_campana:'Navidad',plaza:'Audiencia conjunta'})]).objectives[0]
 const nodes=buildPaidBreakdown(objective)
 assert.equal(nodes.length,2);assert(nodes.every(node=>node.dimension==='type' && node.children.length===0))
})

test('type-first default and inverse plaza view reconcile to exactly the same leaf totals',()=>{
 const campaigns=['AON','Navidad'].flatMap(tipo_campana=>['Nuevo León','Coahuila'].map(plaza=>actual({tipo_campana,plaza})))
 const projections=campaigns.map(row=>goal({tipo_campana:row.tipo_campana,plaza:row.plaza}))
 const objective=model(campaigns,projections).objectives[0]
 for(const mode of ['type','place']){
  const nodes=buildPaidBreakdown(objective,mode)
  assert.equal(nodes.length,2);assert.equal(nodes[0].dimension,mode)
  const leaves=nodes.flatMap(node=>node.children)
  assert.equal(leaves.length,4)
  for(const key of ['spend','budget','result','target']) assert.equal(leaves.reduce((total,node)=>total+node[key],0),objective[key])
 }
})

test('mixed joint and territorial strategies skip only redundant branches',()=>{
 const objective=model([actual({}),actual({plaza:'Coahuila'}),actual({tipo_campana:'Navidad',plaza:'Audiencia conjunta'})]).objectives[0]
 const nodes=buildPaidBreakdown(objective)
 assert.equal(nodes.find(node=>node.label==='AON').children.length,2)
 const joint=nodes.find(node=>node.label==='Navidad')
 assert.equal(joint.children.length,0);assert.deepEqual(joint.context,['Audiencia conjunta'])
 assert.notEqual(paidPlace({}).key,paidPlace({plaza:'Audiencia conjunta'}).key)
})

test('goals are never reused across types or audiences; source order does not matter',()=>{
 const objective=model([actual({tipo_campana:'Navidad'})],[goal({}),goal({tipo_campana:'Navidad',plaza:'Audiencia conjunta'})]).objectives[0]
 const nodes=buildPaidBreakdown(objective)
 assert.equal(nodes.find(row=>row.label==='AON').result,null)
 const christmas=nodes.find(row=>row.label==='Navidad')
 assert.equal(christmas.children.find(row=>row.label==='Nuevo León').target,null)
 assert.equal(christmas.children.find(row=>row.label==='Audiencia conjunta').result,null)
 assert.deepEqual(projectionActual(goal({tipo_campana:'Navidad',plaza:'Audiencia conjunta'}),[actual({tipo_campana:'Navidad'}),actual({tipo_campana:'Navidad',plaza:'Audiencia conjunta',resultado:50,inversion:5})]),{resultado:50,inversion:5})
})

test('zero remains a result, missing stays missing, and aggregate cost is weighted',()=>{
 const totals=paidTotals([actual({resultado:100,inversion:10}),actual({resultado:900,inversion:180})],[goal({proyeccion:100,presupuesto:10,cpr_meta:.1}),goal({proyeccion:900,presupuesto:180,cpr_meta:.2})],'Interacción')
 assert.equal(totals.cost,.19);assert.equal(totals.targetCost,.19);assert.equal(totals.fulfillment,100)
 assert.equal(paidTotals([actual({resultado:0})],[goal({})]).fulfillment,0)
 assert.equal(paidTotals([],[]).result,null)
 assert.equal(paidTotals([actual({resultado:1000,inversion:10})],[],'Alcance').cost,10)
})
