import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildPaidMediaModel,buildPaidBreakdown} from '../src/utils/paidMediaHierarchy.js'
import {paidNavigation} from '../src/utils/paidMediaNavigation.js'
import {paidChartSeries} from '../src/utils/paidMediaChart.js'

const campaigns=['AON','Navidad'].flatMap((tipo_campana,t)=>['Nuevo León','Coahuila'].map((plaza,p)=>({plataforma:'facebook',mes:'2026-11',objetivo:'Interacción',tipo_campana,plaza,resultado:100*(t+1)*(p+1),inversion:10*(t+1)*(p+1)})))
const projections=campaigns.map(c=>({...c,proyeccion:c.resultado*2,presupuesto:c.inversion*2}))
const objective=buildPaidMediaModel({campaigns,projections,platform:'facebook',month:'2026-11'}).objectives[0]

test('campaign-first navigation moves from campaign comparison to plazas; leaf keeps its siblings',()=>{
 const nodes=buildPaidBreakdown(objective,'type')
 const general=paidNavigation(objective,nodes)
 assert.equal(general.current,objective);assert.equal(general.chartNodes.length,2)
 assert(general.chartNodes.every(node=>node.dimension==='type'));assert.equal(general.chartKey,null)
 const aon=nodes.find(node=>node.label==='AON')
 const parent=paidNavigation(objective,nodes,{primary:aon.key})
 assert.equal(parent.current,aon);assert.equal(parent.scope,'AON')
 assert(parent.chartNodes.every(node=>node.dimension==='place'))
 const city=aon.children.find(node=>node.label==='Nuevo León')
 const leaf=paidNavigation(objective,nodes,{primary:aon.key,secondary:city.key})
 assert.equal(leaf.current.result,100)
 assert.deepEqual(leaf.breadcrumbs,['Interacción','AON','Nuevo León'])
 assert.equal(leaf.chartKey,city.key)
 assert.deepEqual(leaf.chartNodes,parent.chartNodes)
 assert.equal(leaf.chartNodes.length,2)
 assert.equal(paidChartSeries(leaf.chartNodes).rows.find(row=>row.key===city.key).value,leaf.current.result)
})

test('plaza-first navigation compares campaign types inside the selected plaza',()=>{
 const nodes=buildPaidBreakdown(objective,'place')
 assert(paidNavigation(objective,nodes).chartNodes.every(node=>node.dimension==='place'))
 const city=nodes.find(node=>node.label==='Nuevo León')
 const christmas=city.children.find(node=>node.label==='Navidad')
 const leaf=paidNavigation(objective,nodes,{primary:city.key,secondary:christmas.key})
 assert.equal(leaf.current.result,200)
 assert.equal(leaf.current.spend,20)
 assert.equal(leaf.scope,'Nuevo León')
 assert(leaf.chartNodes.every(node=>node.dimension==='type'))
 assert.equal(leaf.chartNodes.length,2)
 assert.equal(leaf.chartKey,christmas.key)
 assert.deepEqual(leaf.breadcrumbs,['Interacción','Nuevo León','Navidad'])
})

test('one type across plazas retains the full plaza comparison after selecting a plaza',()=>{
 const only=buildPaidMediaModel({campaigns:campaigns.filter(c=>c.tipo_campana==='AON'),platform:'facebook',month:'2026-11'}).objectives[0]
 const nodes=buildPaidBreakdown(only)
 const selected=paidNavigation(only,nodes,{primary:nodes[0].key})
 assert.equal(selected.chartNodes.length,2)
 assert.equal(selected.chartKey,nodes[0].key)
 assert.equal(selected.current,nodes[0])
})

test('invalid selection falls back safely to the objective and never introduces another objective',()=>{
 const mixed=[...campaigns,{...campaigns[0],objetivo:'Alcance',resultado:999999}]
 const model=buildPaidMediaModel({campaigns:mixed,platform:'facebook',month:'2026-11'})
 const interaction=model.objectives.find(o=>o.key==='interaccion')
 const nodes=buildPaidBreakdown(interaction)
 const invalid=paidNavigation(interaction,nodes,{primary:'old-key',secondary:'old-city'})
 assert.equal(invalid.current,interaction)
 assert.equal(invalid.chartNodes.reduce((sum,node)=>sum+node.result,0),900)
 assert(!paidChartSeries(invalid.chartNodes).rows.some(row=>row.value===999999))
})

test('chart pairs the same metric and goal, preserves null and zero and scales small costs correctly',()=>{
 const nodes=[{key:'a',label:'A',result:0,target:100,spend:20,budget:40,fulfillment:0,cost:.001},{key:'b',label:'B',result:200,target:null,spend:30,budget:null,fulfillment:null,cost:.002}]
 const results=paidChartSeries(nodes,'result')
 assert.equal(results.showGoal,true);assert.equal(results.rows[0].value,0);assert.equal(results.rows[1].goal,null)
 const spend=paidChartSeries(nodes,'spend')
 assert.equal(spend.rows[0].value,20);assert.equal(spend.rows[0].goal,40)
 const completion=paidChartSeries(nodes,'fulfillment')
 assert.equal(completion.showGoal,false);assert.equal(completion.rows[0].value,0);assert.equal(completion.rows[1].value,null)
 const costs=paidChartSeries(nodes,'cost')
 assert.equal(costs.showGoal,false);assert.equal(costs.max,.002)
 assert.equal(paidChartSeries([{key:'x',label:'X',result:null,target:null}]).hasData,false)
 assert.equal(paidChartSeries([{key:'x',label:'X',result:0,target:0}]).hasData,true)
})
