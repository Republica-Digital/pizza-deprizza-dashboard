import {test} from 'node:test'
import assert from 'node:assert/strict'
import {findingCards,findingBlocks,exportFindingBlocks} from '../src/utils/findingCards.js'
import {validateDocument} from '../server/content.js'
import {editorialRows} from '../src/utils/editorExport.js'
import {gasHarness} from './helpers/gas-harness.mjs'
import {imageData,imageURL} from '../server/images.js'
const block=(id,type,text,extra={})=>({id,type,text,color:'#ffffff',size:16,bold:false,italic:false,underline:false,...extra})

test('separate findings retain their title, text, lists and image through server validation',()=>{
 const src='/api?action=image&month=2026-11&id='+'a'.repeat(64)
 const cards=[
  {id:'first',title:'Lo que funcionó',blocks:[block('p','paragraph','Descripción'),block('img','image','Pie de imagen',{src}),block('list','bullet','Una idea\nOtra idea')]},
  {id:'second',title:'Siguientes pasos',blocks:[block('steps','number','Primer paso\nSegundo paso')]},
 ]
 const document=validateDocument({version:0,groups:{'overview:target-a':{label:'Resumen',blocks:findingBlocks(cards)}},recommendations:findingBlocks(cards)},'2026-11')
 assert.deepEqual(findingCards(document.groups['overview:target-a'].blocks),cards.map(card=>({...card,blocks:card.blocks.map(b=>({...b,findingId:card.id,findingTitle:card.title}))})))
 assert.equal(findingCards(document.recommendations)[0].blocks[1].src,src)
 assert.throws(()=>validateDocument({...document,recommendations:document.recommendations.map(b=>b.type==='image'?{...b,src:src.replace('2026-11','2026-12')}:b)},'2026-11'))
})

test('legacy paragraphs, headings and images remain in order when edited as a card',()=>{
 const old=[block('a','h2','Título anterior'),block('b','paragraph','Texto anterior'),block('c','number','Paso anterior')]
 const cards=findingCards(old)
 assert.equal(cards.length,1)
 assert.deepEqual(cards[0].blocks,old)
 const saved=findingBlocks([{...cards[0],title:'Nuevo título'}])
 assert.deepEqual(saved.map(({findingId,findingTitle,...b})=>b),old)
 assert.equal(findingCards(saved)[0].title,'Nuevo título')
})

test('reordering and deleting a card keep images with their own finding and exports include card titles',()=>{
 const cards=[{id:'one',title:'Primero',blocks:[block('a','paragraph','Texto A')]},{id:'two',title:'Segundo',blocks:[block('b','number','Uno\nDos')]}]
 const reordered=findingBlocks([cards[1],cards[0]])
 assert.deepEqual(findingCards(reordered).map(c=>c.title),['Segundo','Primero'])
 const exported=exportFindingBlocks(reordered)
 assert.deepEqual(exported.map(b=>b.text),['Segundo','Uno','Dos','Primero','Texto A'])
 const doc={groups:{overview:{label:'Punto',blocks:reordered}},recommendations:reordered}
 assert(editorialRows(doc,'2026-11').every(row=>row.descripcion.includes('Segundo')&&row.descripcion.includes('Primero')))
 const remaining=findingBlocks(findingCards(reordered).filter(c=>c.id!=='two'))
 assert.equal(remaining.length,1)
 assert.equal(remaining[0].findingId,'one')
})

test('card metadata stays bounded and does not accept invalid identifiers or long titles',()=>{
 for(const extra of [{findingId:'bad/id',findingTitle:'x'},{findingId:'valid',findingTitle:'x'.repeat(151)}]) {
  assert.throws(()=>validateDocument({version:0,groups:{},recommendations:[block('x','paragraph','Text',extra)]},'2026-11'))
 }
})

test('the existing Apps Script stores titled image cards without a script migration',()=>{
 const gas=gasHarness(),month='2026-11'
 const image=imageData('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGJ0AAAAASUVORK5CYII=')
 assert.equal(gas.request({action:'uploadImage',month,id:image.id,mime:image.mime,base64:image.base64}).ok,true)
 const cards=[{id:'card-one',title:'Imagen y descripción',blocks:[block('text','paragraph','Texto a un lado'),block('image','image','Pie',{src:imageURL(month,image.id)})]},{id:'card-two',title:'Otro hallazgo',blocks:[block('list','bullet','Idea A\nIdea B')]}]
 const blocks=findingBlocks(cards),document=validateDocument({version:0,groups:{overview:{label:'Punto',blocks}},recommendations:blocks},month)
 assert.equal(gas.request({action:'save',month,document}).document.version,1)
 const loaded=gas.request({action:'load',month}).document
 for(const content of [loaded.groups.overview.blocks,loaded.recommendations]) {
  const saved=findingCards(content)
  assert.equal(saved[0].title,'Imagen y descripción')
  assert.equal(saved[0].blocks[1].src,imageURL(month,image.id))
  assert.equal(saved[1].title,'Otro hallazgo')
  assert.equal(saved[1].blocks.length,1)
 }
})
