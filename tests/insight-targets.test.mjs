import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateDocument} from '../server/content.js'
import {validateInsightTarget} from '../src/utils/insightTargets.js'

test('element associations survive server validation without changing existing notes',()=>{
 const target={anchor:'chart-Distribución de inversión',ordinal:0,path:'div:nth-of-type(2) > svg:nth-of-type(1)'}
 const groups={
  'overview:target-a':{label:'Gráfica',blocks:[],target},
  'instagram:custom-old':{label:'Prueba anterior',blocks:[]},
 }
 const result=validateDocument({version:0,groups,recommendations:[]},'2026-11')
 assert.deepEqual(result.groups['overview:target-a'].target,target)
 assert.deepEqual(result.groups['instagram:custom-old'],groups['instagram:custom-old'])
 assert.deepEqual(validateInsightTarget({anchor:'',ordinal:0,path:'main:nth-of-type(1)'}),{anchor:'',ordinal:0,path:'main:nth-of-type(1)'})
})

test('element targets cannot escape their scope or inject selectors',()=>{
 for(const path of ['body','div, script','div:nth-of-type(1) + button','iframe[src="x"]','div:nth-of-type(0)','div:nth-of-type(1) { color: red }']) {
  assert.throws(()=>validateDocument({version:0,recommendations:[],groups:{'overview:target-a':{label:'x',blocks:[],target:{anchor:'',ordinal:0,path}}}},'2026-11'))
 }
 for(const ordinal of [-1,1000,1.5,'0'])assert.throws(()=>validateInsightTarget({anchor:'',ordinal,path:''}))
})
