import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contribution,socialAttribution,tiktokAttribution} from '../src/utils/pizzaAttribution.js'
import {normalizePizzaRow} from '../src/utils/pizzaSheet.js'
test('gross interactions use the selected month, not another month',()=>{
 const data={mes:'2026-11',interacciones:86199}
 const paid=normalizePizzaRow({'año':2026,mes:'noviembre','Interacción Total':13585},'facebookPaid')
 assert.equal(socialAttribution([paid],data,'facebook','interacciones').value,13585)
 assert.equal(socialAttribution([paid],{...data,mes:'2026-10'},'facebook','interacciones'),null)
 assert.equal(socialAttribution([paid,paid],data,'facebook','interacciones'),null)
})
test('missing and incompatible metrics remain hidden',()=>{
 assert.equal(contribution(undefined,100),null)
 assert.equal(contribution(101,100),null)
 assert.equal(contribution(10,0),null)
 assert.equal(contribution(0,100).percent,0)
 const data={mes:'2026-11',nuevos_seguidores:875,publicaciones:43}
 const paid={mes:data.mes,me_gusta_pagina_pagados:235,publicaciones:100}
 assert.equal(socialAttribution([paid],data,'facebook','nuevos_seguidores'),null)
 assert.equal(socialAttribution([paid],data,'facebook','publicaciones'),null)
})
test('TikTok uses only complete explicit metrics from TikTok campaigns',()=>{
 const data={mes:'2026-11',views:100}
 const rows=[{mes:data.mes,_platform:'tiktok',views:25},{mes:data.mes,_platform:'tiktok',views:15},{mes:data.mes,_platform:'meta',views:100}]
 assert.equal(tiktokAttribution(rows,data,'views').percent,40)
 assert.equal(tiktokAttribution([],data,'views'),null)
 assert.equal(tiktokAttribution([...rows,{mes:data.mes,_platform:'tiktok'}],data,'views'),null)
})
