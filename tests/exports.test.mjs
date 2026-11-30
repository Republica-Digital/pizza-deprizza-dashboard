import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ExcelJS from 'exceljs'
import {exportDashboardPDF} from '../src/utils/exportPDF.js'
import {exportDashboardData} from '../src/utils/exportToExcel.js'
import {editorialRows} from '../src/utils/editorExport.js'

const campaign=(platform,plaza,result,spend)=>({plataforma:platform,plaza,mes:'2026-11',tipo_campana:'AON',objetivo:'Alcance',nombre_campana:`${platform} - ${plaza}`,resultado:result,inversion:spend,impresiones:result*3})
const campaigns=[campaign('meta','Nuevo León',1000,100),campaign('meta','Coahuila',2000,200),campaign('facebook','Nuevo León',500,50)]
const projections=campaigns.map(c=>({...c,resultado:undefined,meta:c.resultado*1.1,proyeccion:c.resultado*1.1,presupuesto:c.inversion*1.1,cpr_meta:100}))
const paragraph=(id,text,extra={})=>({id,type:'paragraph',text,color:'#ffffff',size:16,...extra})
const notes={version:0,groups:{'facebook:test':{label:'Facebook finding',blocks:[paragraph('long',('A complete finding must remain readable. ').repeat(150)+'FINAL_SENTENCE',{findingId:'long',findingTitle:'FindingTitle'}),{...paragraph('image','Image caption',{findingId:'long',findingTitle:'FindingTitle'}),type:'image',src:'/api?action=image&month=2026-11&id='+'a'.repeat(64)}]}},recommendations:[paragraph('learn','Learning text',{findingId:'learning',findingTitle:'LearningTitle',findingCategory:'learning'}),paragraph('act','Recommendation text',{findingId:'action',findingTitle:'ActionTitle',findingCategory:'recommendation'})]}
const social={mes:'2026-11',seguidores:100,nuevos_seguidores:10,alcance:500,interacciones:20,engagement_rate:.04,views:800,publicaciones:5}
const data={facebook:social,instagram:social,tiktok:social,campanas:campaigns,proyecciones:projections,topPosts:[],competencia:[],sentiment:null,sentimentCapturas:[],googleAds:[],observaciones:[],hallazgos:editorialRows(notes,'2026-11')}
const options={brandConfig:{marca_id:'pizza-deprizza',nombre:'Pizza Deprizza'},filteredData:data,allData:{facebook:[social],instagram:[social],tiktok:[social],campanas:campaigns,proyecciones:projections,competencia:[]},selectedMonth:'2026-11',features:{googleAds:false},editorialDocument:notes,download:false}

test('Excel reopens successfully with Meta spend once, correct plaza actuals and distinct conclusions',async()=>{
 const exported=await exportDashboardData(options)
 const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(exported.buffer)
 assert(workbook.getWorksheet('Meta - Campañas híbridas'))
 assert(workbook.getWorksheet('Aprendizajes'));assert(workbook.getWorksheet('Recomendaciones'))
 const summary=workbook.getWorksheet('Resumen Ejecutivo'),totals=[]
 summary.eachRow(row=>{if(row.getCell(1).value==='TOTAL')totals.push(row.getCell(10).value)})
 assert(totals.includes(350))
 const target=workbook.getWorksheet('Proyecciones'),actuals=[]
 target.eachRow(row=>{if(String(row.getCell(1).value).includes('Alcance /'))actuals.push(row.getCell(4).value)})
 assert.deepEqual(actuals.sort((a,b)=>a-b),[500,1000,2000])
 let hasLearning=false,hasAction=false
 workbook.getWorksheet('Aprendizajes').eachRow(row=>{if(row.values.includes('LearningTitle'))hasLearning=true})
 workbook.getWorksheet('Recomendaciones').eachRow(row=>{if(row.values.includes('ActionTitle'))hasAction=true})
 assert(hasLearning&&hasAction)
})

test('PDF is a landscape presentation with working destinations, complete long findings and images',async()=>{
 const logo=await readFile(new URL('../public/brand/pizza-deprizza-logo.png',import.meta.url))
 const result=await exportDashboardPDF({...options,compress:false,imageLoader:async()=>({data:new Uint8Array(logo)})})
 const bytes=Buffer.from(result.bytes),content=bytes.toString('latin1')
 assert(content.startsWith('%PDF'))
 assert(content.includes('/Subtype /Link'))
 assert(content.includes('/Dest ['))
 assert(content.includes('FINAL_SENTENCE'))
 assert(content.includes('LearningTitle')&&content.includes('ActionTitle'))
 assert(content.includes('/Subtype /Image'))
 assert(result.sections.every(section=>section.page>2&&section.page<=result.pageCount))
 assert(result.pageCount>10)
})

test('both exports trigger a downloadable file in the browser path',async()=>{
 const previous=globalThis.document,clicked=[]
 globalThis.document={body:{appendChild(){}},createElement(){return {click(){clicked.push({filename:this.download,url:this.href})},remove(){}}}}
 try{
  await exportDashboardData({...options,download:true})
  await exportDashboardPDF({...options,editorialDocument:{version:0,groups:{},recommendations:[]},download:true})
  assert.equal(clicked.length,2)
  assert(clicked.some(file=>file.filename.endsWith('.xlsx')))
  assert(clicked.some(file=>file.filename.endsWith('.pdf')))
  assert(clicked.every(file=>file.url.startsWith('blob:')))
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
})

test('a missing protected finding image stops export rather than silently discarding it',async()=>{
 await assert.rejects(exportDashboardPDF({...options,imageLoader:async()=>{throw new Error('Image unavailable')}}),/Image unavailable/)
})
