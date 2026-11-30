import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recommendationGroups,mergeRecommendationGroup,recommendationExportSections} from '../src/utils/recommendationGroups.js'
import {validateDocument} from '../server/content.js'
import {editorialRows} from '../src/utils/editorExport.js'
import {gasHarness} from './helpers/gas-harness.mjs'

const block=(id,category,text)=>({id,type:'paragraph',text,color:'#ffffff',size:16,findingId:`card-${id}`,findingTitle:`Título ${id}`,...(category?{findingCategory:category}:{})})

test('editing either column preserves the latest saved content in the other',()=>{
 const initial=[block('a','learning','Aprendizaje'),block('b','recommendation','Acción')]
 const leftSaved=mergeRecommendationGroup(initial,'learning',[block('a',null,'Aprendizaje editado')])
 const bothSaved=mergeRecommendationGroup(leftSaved,'recommendation',[block('b',null,'Acción editada')])
 const groups=recommendationGroups(bothSaved)
 assert.equal(groups.learning[0].text,'Aprendizaje editado')
 assert.equal(groups.recommendation[0].text,'Acción editada')
 assert.equal(groups.learning[0].findingCategory,'learning')
 assert.equal(groups.recommendation[0].findingCategory,'recommendation')
 assert.deepEqual(recommendationGroups(mergeRecommendationGroup(bothSaved,'learning',[])).recommendation,groups.recommendation)
})

test('legacy comments remain visible without being discarded or silently reclassified as actions',()=>{
 const old=[{id:'old',type:'paragraph',text:'Comentario anterior',color:'#ffffff',size:16}]
 assert.deepEqual(recommendationGroups(old),{learning:old,recommendation:[]})
 const merged=mergeRecommendationGroup(old,'recommendation',[block('new',null,'Nueva acción')])
 assert.deepEqual(recommendationGroups(merged).learning,old)
})

test('categories persist through the unchanged Apps Script and export as distinct sections',()=>{
 const gas=gasHarness(),month='2026-11'
 const recommendations=[block('a','learning','Aprendizaje'),block('b','recommendation','Acción')]
 const document=validateDocument({version:0,groups:{},recommendations},month)
 assert.equal(gas.request({action:'save',month,document}).document.version,1)
 const loaded=gas.request({action:'load',month}).document
 const groups=recommendationGroups(loaded.recommendations)
 assert.equal(groups.learning.length,1);assert.equal(groups.recommendation.length,1)
 assert.deepEqual(recommendationExportSections(loaded.recommendations).map(g=>g.label),['Aprendizajes','Recomendaciones'])
 assert.deepEqual(editorialRows(loaded,month).map(r=>r.tipo),['aprendizaje','recomendacion'])
 assert.throws(()=>validateDocument({...document,recommendations:[{...recommendations[0],findingCategory:'other'}]},month))
})
