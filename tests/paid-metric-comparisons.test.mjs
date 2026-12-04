import {test} from 'node:test'
import assert from 'node:assert/strict'
import {metricDelta,metricTone,deltaText,previousScope} from '../src/utils/paidMetricComparisons.js'
import {paidTotals} from '../src/utils/paidMediaHierarchy.js'

test('goal colors respect higher results, lower costs and two-sided budget control',()=>{
 assert.equal(metricTone(-5),'orange');assert.equal(metricTone(-5.01),'red');assert.equal(metricTone(10),'green')
 for(const sign of [-1,1]){assert.equal(metricTone(sign*2,'budget'),'yellow');assert.equal(metricTone(sign*10,'budget'),'orange');assert.equal(metricTone(sign*20,'budget'),'red')}
 assert.equal(metricTone(0,'budget'),'neutral');assert.equal(metricTone(-20,'lower'),'green');assert.equal(metricTone(20,'lower'),'red');assert.equal(metricTone(-2,'lower'),'yellow')
 assert.equal(metricTone(-20,'budget',true),'neutral');assert.equal(metricTone(20,'budget',true),'neutral')
 assert.equal(metricTone(-20,'lower',true),'green');assert.equal(metricTone(-20,'higher',true),'red')
})
test('changes preserve signs, handle missing/zero baselines and never imply infinity or equality for tiny changes',()=>{
 assert.equal(metricDelta(100,100),0);assert.equal(metricDelta(0,100),-100)
 assert.equal(metricDelta(100,0),null);assert.equal(metricDelta(null,100),null);assert.equal(metricDelta(0,0),0)
 assert.equal(deltaText(-.001),'−<0.01%');assert.equal(deltaText(0),'0.00%');assert.equal(deltaText(-25),'−25.00%')
})
test('monthly comparisons follow the selected type and plaza, independently of grouping order',()=>{
 const campaigns=[{tipo_campana:'AON',plaza:'Nuevo León',resultado:100,inversion:40},{tipo_campana:'Navidad',plaza:'Nuevo León',resultado:300,inversion:100},{tipo_campana:'AON',plaza:'Coahuila',resultado:500,inversion:200}]
 const previous={...paidTotals(campaigns,[],'Interacción'),label:'Interacción'}
 const type={dimension:'type',key:'mensual'},place={dimension:'place',key:'nuevo leon'}
 assert.equal(previousScope(previous,type,place).result,100)
 assert.equal(previousScope(previous,place,type).result,100)
 assert.equal(previousScope(previous,type).result,600)
 assert.equal(previousScope(previous,{dimension:'place',key:'sonora'}),undefined)
 assert.equal(previousScope(undefined,type),undefined)
})
test('ETR/RTR targets are weighted by impressions, and incomplete differing targets remain missing',()=>{
 const c=[{resultado:40,inversion:10,impresiones:1000}]
 const p=[{proyeccion:30,impresiones:1000,rtr:3},{proyeccion:180,impresiones:3000,rtr:6}]
 const total=paidTotals(c,p,'Interacción')
 assert.equal(total.rate,4);assert.equal(total.targetRate,5.25)
 assert.equal(paidTotals(c,[{rtr:3},{rtr:3}],'Interacción').targetRate,3)
 assert.equal(paidTotals(c,[{rtr:3},{rtr:6}],'Interacción').targetRate,null)
 assert.equal(paidTotals(c,[{rtr:3},{}],'Interacción').targetRate,null)
})
