import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizePizzaRow,monthOf,number} from '../src/utils/pizzaSheet.js'
test('normalizes exact Pizza Deprizza social headers, year and Spanish month',()=>{
 const r=normalizePizzaRow({'año':'2026',mes:'Noviembre',fecha:'30/11/2026',seguidores:'10,520','Interacción Total':'1,234','engagement_rate':'6.2%','reproducciones de video':'40,000'},'facebook')
 assert.equal(r.mes,'2026-11');assert.equal(r.fecha,'2026-11-30');assert.equal(r.interacciones,1234);assert.equal(r.engagement_rate,.062);assert.equal(r.views,40000)
 assert.equal(r.marca,'pizza-deprizza');assert.equal(r.seguidores,10520)
})
test('year and numeric month are combined without parsing month as a JS date',()=>{
 assert.equal(monthOf({ano:2025,mes:12}),'2025-12');assert.equal(monthOf({ano:2026,mes:1}),'2026-01');assert.equal(monthOf({mes:'2026-03'}),'2026-03');assert.equal(monthOf({ano:2026,mes:13}),null)
})
test('projections, campaigns, competitors and top posts map different source names',()=>{
 const base={'año':2026,mes:11}
 const p=normalizePizzaRow({...base,Medio:'FB',Resultados:'20,000',presupuesto:'$1,500.50','RTR%':'20%',objetivo:'Alcance'},'proyecciones')
 assert.equal(p.plataforma,'facebook');assert.equal(p.proyeccion,20000);assert.equal(p.presupuesto,1500.5);assert.equal(p.rtr,20);assert.equal(p.metrica_rtr,'RTR')
 const c=normalizePizzaRow({...base,medio:'IG','nombre_campaña':'Pizza noviembre','inversión':'2,500','interacción':'820'},'campanas')
 assert.equal(c.plataforma,'instagram');assert.equal(c.nombre_campana,'Pizza noviembre');assert.equal(c.inversion,2500)
 const competitor=normalizePizzaRow({...base,plataforma:'TikTok',Interacción:'1,500',posts:8,engagement_pct:'2.5%'},'competencia')
 assert.equal(competitor.red,'tiktok');assert.equal(competitor.interaccion,1500);assert.equal(competitor.posts,8);assert.equal(competitor.engagement_pct,.025)
 const post=normalizePizzaRow({...base,'Interacciónes':90,imagen_url:'https://example.com/a.png'},'topPosts')
 assert.equal(post.interacciones,90)
})
test('completion views never masquerade as six-second views; missing stays missing',()=>{
 const r=normalizePizzaRow({'año':2026,mes:11,'reproducciones completas':500,vtr:'10%'},'tiktok')
 assert.equal(r.reproducciones_completas,500);assert.equal(r.views_6s,undefined);assert.equal(r.vtr,.1)
 assert.equal(number(''),undefined);assert.equal(number('0'),0);assert.equal(number('n/a'),undefined)
})
test('sentiment uses percentage points for the original gauge, while social rates use ratios',()=>{
 const s=normalizePizzaRow({'año':2026,mes:11,positivo_pct:'75%',neutro_pct:.2,negativo_pct:'5%'},'sentiment')
 assert.equal(s.positivo_pct,75);assert.equal(s.neutro_pct,20);assert.equal(s.negativo_pct,5)
})
