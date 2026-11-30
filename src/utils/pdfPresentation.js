import {jsPDF} from 'jspdf'
import {buildReportData,reportNumber} from './reportData.js'
import {PDF_BRAND_LOGO} from './pdfBrandAsset.js'
import {plazaSummary} from './plazas.js'

const W=320,H=180,M=18,BOTTOM=157
const C={bg:[16,15,15],panel:[28,27,27],orange:[244,132,22],white:[255,255,255],muted:[184,181,181],line:[62,58,55]}
const safe=value=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[\u2010-\u2015]/g,'-')
const rgb=hex=>/^#[a-f0-9]{6}$/i.test(hex||'')?hex.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16)):C.white
const face=block=>block?.bold&&block?.italic?'bolditalic':block?.bold?'bold':block?.italic?'italic':'normal'

export async function defaultReportImage(src) {
 const response=await fetch(src,{credentials:'same-origin',signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw new Error('No se pudo cargar una imagen del informe. Revisa tu sesión y vuelve a intentar.')
 const bytes=new Uint8Array(await response.arrayBuffer())
 return {data:bytes}
}

export async function exportPresentationPDF({download=true,compress=true,imageLoader=defaultReportImage,onProgress,...options}) {
 const model=buildReportData(options)
 const pdf=new jsPDF({orientation:'landscape',unit:'mm',format:[W,H],compress})
 pdf.setProperties({title:`Pizza Deprizza | ${model.period}`,subject:'Informe mensual de resultados digitales',author:'Pizza Deprizza',creator:'Dashboard Pizza Deprizza'})
 const sections=[],indexPages=Math.max(1,Math.ceil(model.sections.length/14)),imageCache=new Map()
 const text=(value,x,y,size=12,color=C.white,style='normal')=>{pdf.setFont('helvetica',style);pdf.setFontSize(size);pdf.setTextColor(...color);pdf.text(safe(value),x,y)}
 const lines=(value,width,size=12,style='normal')=>{pdf.setFont('helvetica',style);pdf.setFontSize(size);return pdf.splitTextToSize(safe(value),width)}
 const box=(x,y,w,h,fill=C.panel,radius=3)=>{pdf.setFillColor(...fill);pdf.roundedRect(x,y,w,h,radius,radius,'F')}
 const background=()=>{pdf.setFillColor(...C.bg);pdf.rect(0,0,W,H,'F');pdf.setFillColor(...C.orange);pdf.rect(0,0,3,H,'F')}
 const footer=()=>{
  pdf.setDrawColor(...C.line);pdf.setLineWidth(.2);pdf.line(M,166,W-M,166)
  text('Pizza Deprizza',M,172,9,C.muted);text(model.period,130,172,9,C.muted)
  text('Índice',W-47,172,9,C.orange);pdf.link(W-49,167,18,7,{pageNumber:2})
  text(String(pdf.internal.getCurrentPageInfo().pageNumber),W-22,172,9,C.muted)
 }
 const header=(title,eyebrow='RESULTADOS DIGITALES')=>{
  background();pdf.addImage(PDF_BRAND_LOGO,'PNG',W-68,12,50,50*60/201)
  text(eyebrow,M,18,9,C.orange,'bold')
  const heading=lines(title,W-100,23,'bold')
  heading.forEach((line,i)=>text(line,M,31+i*9,23,C.white,'bold'))
  footer();return Math.max(49,38+heading.length*9)
 }
 const slide=(title,eyebrow)=>{pdf.addPage([W,H],'landscape');return header(title,eyebrow)}
 const metrics=(items,y)=>{
  if(!items?.length)return y
  const gap=4,width=(W-M*2-gap*(items.length-1))/items.length
  items.forEach((item,i)=>{
   const x=M+i*(width+gap);box(x,y,width,31)
   pdf.setFillColor(...C.orange);pdf.rect(x,y+5,1,21,'F')
   lines(item.label,width-10,9,'bold').slice(0,2).forEach((line,j)=>text(line,x+5,y+7+j*4,9,C.muted,'bold'))
   let size=22
   pdf.setFont('helvetica','bold');pdf.setFontSize(size)
   while(pdf.getTextWidth(safe(item.value))>width-10&&size>13){size--;pdf.setFontSize(size)}
   text(item.value,x+5,y+24,size,C.white,'bold')
  })
  return y+38
 }
 const image=src=>{
  if(!imageCache.has(src))imageCache.set(src,Promise.resolve(imageLoader(src)).then(result=>{
   const properties=pdf.getImageProperties(result.data)
   return {...result,width:properties.width,height:properties.height,format:properties.fileType}
  }))
  return imageCache.get(src)
 }
 const drawImage=(asset,x,y,w,h)=>{
  const scale=Math.min(w/asset.width,h/asset.height),width=asset.width*scale,height=asset.height*scale
  pdf.addImage(asset.data,asset.format,x+(w-width)/2,y+(h-height)/2,width,height)
 }
 const dataTable=(section)=>{
  let y=metrics(section.metrics,slide(section.title))
  if(!section.headers.length)return
  const widths=section.headers.length===2?[170,114]:section.headers.map((_,i)=>i===0?284*.29:284*.71/(section.headers.length-1))
  const head=()=>{
   box(M,y,W-M*2,12,[45,34,23],1)
   let x=M
   section.headers.forEach((label,i)=>{lines(label,widths[i]-6,10,'bold').slice(0,2).forEach((line,j)=>text(line,x+3,y+5+j*4.4,10,C.orange,'bold'));x+=widths[i]})
   y+=13
  }
  head()
  for(const [index,row] of section.rows.entries()) {
   const cells=row.map((value,i)=>lines(value,widths[i]-6,11)),lineCount=Math.max(1,...cells.map(cell=>cell.length))
   // Split very long cells into continuation rows rather than clipping their text.
   for(let first=0;first<lineCount;first+=10) {
    const count=Math.min(10,lineCount-first),height=Math.max(11,count*4.9+4)
    if(y+height>BOTTOM){y=metrics(section.metrics,slide(section.title,'RESULTADOS · CONTINUACIÓN'));head()}
    if(index%2===0)box(M,y,W-M*2,height,[24,23,23],1)
    let x=M
    cells.forEach((cell,i)=>{cell.slice(first,first+count).forEach((line,j)=>text(line,x+3,y+6+j*4.9,11,i===0?C.white:C.muted,i===0?'bold':'normal'));x+=widths[i]})
    y+=height+1
   }
  }
  if(!section.rows.length)text('Sin registros para este periodo.',M,y+8,13,C.muted)
 }
 const textUnits=(blocks,width)=>{
  const units=[];let number=0
  for(const block of blocks) {
   if(block.type==='image'&&!block.text)continue
   const isHeading=['h2','h3'].includes(block.type),size=isHeading?15:Math.max(11,Math.min(17,(block.size||16)*.8))
   const style=isHeading?'bold':face(block),color=rgb(block.color)
   const readable=color.every(c=>c<65)?C.white:color
   const paragraphs=safe(block.type==='image'?`Imagen: ${block.text}`:block.text).split('\n')
   for(const paragraph of paragraphs) {
    if(block.type==='number')number++;else if(block.type!=='image')number=0
    const prefix=block.type==='bullet'?'• ':block.type==='number'?`${number}. `:''
    for(const line of lines(prefix+paragraph,width,size,style))units.push({line,size,style,color:readable,height:size*.3528*1.4,underline:block.underline})
   }
   units.push({line:'',height:2})
  }
  return units
 }
 const finding=async(section,card,label='HALLAZGOS')=>{
  const images=card.blocks.filter(b=>b.type==='image')
  const loaded=await Promise.all(images.map(async item=>{
   try{return await image(item.src)}catch(error){if(!item.soft)throw error;return {missing:true,src:item.src}}
  }))
  const textWidth=images.length?166:268
  const content=textUnits(card.blocks,textWidth)
  let cursor=0,part=0
  do {
   const y=metrics(section.metrics,slide(section.title,label)),title=lines(card.title||'Hallazgo',268,17,'bold')
   const cardTop=y,bodyTop=y+10+title.length*7,bodyHeight=BOTTOM-bodyTop-6
   box(M,cardTop,284,BOTTOM-cardTop)
   title.forEach((line,i)=>text(line,M+7,cardTop+10+i*7,17,C.orange,'bold'))
   let textX=M+8
   if(images.length){
    const asset=loaded[Math.min(part,loaded.length-1)]
    if(asset?.missing){box(M+7,bodyTop,86,bodyHeight,[39,36,33]);text('Imagen no disponible',M+12,bodyTop+16,11,C.muted);text('Abrir fuente',M+12,bodyTop+24,11,C.orange);pdf.link(M+7,bodyTop,86,bodyHeight,{url:asset.src})}
    else if(asset)drawImage(asset,M+7,bodyTop,86,bodyHeight)
    textX=M+104
   }
   let used=0
   if(cursor<content.length&&content[cursor].height>bodyHeight)throw new Error('El contenido no cabe en la lámina. Reduce el tamaño del título del hallazgo.')
   while(cursor<content.length&&used+content[cursor].height<=bodyHeight){
    const unit=content[cursor++];used+=unit.height
    if(unit.line){text(unit.line,textX,bodyTop+used,unit.size,unit.color,unit.style);if(unit.underline){pdf.setDrawColor(...unit.color);pdf.setLineWidth(.15);pdf.line(textX,bodyTop+used+.5,textX+pdf.getTextWidth(unit.line),bodyTop+used+.5)}}
   }
   if(bodyHeight<8)throw new Error('El título del hallazgo es demasiado largo para el informe. Acórtalo antes de exportar.')
   part++
  }while(cursor<content.length||part<loaded.length)
 }
 // Cover: a true presentation layout, drawn from data, never a dashboard screenshot.
 background();pdf.addImage(PDF_BRAND_LOGO,'PNG',M,18,75,75*60/201)
 text('INFORME MENSUAL',M,64,12,C.orange,'bold')
 text('Resultados',M,89,39,C.white,'bold');text('digitales',M,106,39,C.white,'bold')
 text(model.period,M,127,20,C.orange,'bold')
 text('Desempeño · Campañas · Hallazgos',M,143,12,C.muted)
 model.summary.forEach((item,i)=>{const x=181+(i%2)*62,y=53+Math.floor(i/2)*43;box(x,y,57,36);lines(item.label,47,9,'bold').forEach((line,j)=>text(line,x+5,y+7+j*4,9,C.muted,'bold'));text(item.value,x+5,y+28,item.value.length>12?14:19,C.white,'bold')})
 for(let i=0;i<indexPages;i++)slide('Contenido','ÍNDICE CLICABLE')
 for(const [index,section] of model.sections.entries()) {
  onProgress?.(index+1,model.sections.length,section.title)
  const firstPage=pdf.getNumberOfPages()+1
  if(!section.findingsOnly)dataTable(section)
  if(section.barChart?.length){let y=metrics(section.metrics,slide(section.title,'INVERSIÓN POR MEDIO'));const max=Math.max(...section.barChart.map(r=>r.value),1);section.barChart.forEach(row=>{text(row.label,M,y+4,12,C.white,'bold');box(M+90,y-1,160,8,[42,38,34],1);box(M+90,y-1,Math.max(.1,row.value/max*160),8,C.orange,1);text(reportNumber(row.value),W-47,y+5,11,C.muted);y+=19})}
  if(section.description)await finding(section,{title:'Análisis de la conversación',blocks:[{type:'paragraph',text:section.description,size:18}]},'SENTIMENT')
  for(const capture of section.captures||[])await finding(section,{title:capture.titulo||'Comentario',blocks:[{type:'paragraph',text:capture.descripcion||'',size:18}]},'CONVERSACIÓN')
  for(const [i,post] of (section.posts||[]).entries()) {
   const source=String(post.embed_url||'').match(/https?:\/\/[^\s"'<>]+/)?.[0]
   if(!post.imagen_url&&!source)continue
   const blocks=[{type:'paragraph',text:post.descripcion||'',size:18},...(source?[{type:'paragraph',text:`Publicación: ${source}`,size:14}]:[]),...(post.imagen_url?[{type:'image',src:post.imagen_url,text:'',soft:true}]:[])]
   await finding({...section,metrics:[{label:'Alcance',value:reportNumber(post.alcance)},{label:'Interacciones',value:reportNumber(post.interacciones)},{label:'Visualizaciones',value:reportNumber(post.views)}]}, {title:`Contenido ${i+1} · ${post.clasificacion||post.tipo_top||'Destacado'}`,blocks},'CONTENIDOS')
  }
  for(const card of section.findings){
   const plaza=card.target?.anchor?.match(/^plaza-(facebook|instagram|meta|tiktok)-(.+)$/)
   let context=section
   if(plaza&&plaza[2]!=='__all__'){
    const rows=(options.filteredData.campanas||[]).filter(r=>r.plataforma===plaza[1]),targets=(options.filteredData.proyecciones||[]).filter(r=>r.plataforma===plaza[1])
    const summary=plazaSummary(rows,targets,plaza[1],plaza[2]),label=summary.campaigns[0]?.plaza||summary.projections[0]?.plaza||plaza[2]
    context={...section,title:`${section.title} · ${label}`,metrics:[{label:'Inversión de la plaza',value:summary.spend.toLocaleString('es-MX',{style:'currency',currency:'MXN'})},{label:'Presupuesto de la plaza',value:summary.budget.toLocaleString('es-MX',{style:'currency',currency:'MXN'})},{label:summary.objectives.length===1?summary.objectives[0].label:'Objetivos',value:reportNumber(summary.objectives.length===1?summary.objectives[0].actual:summary.objectives.length)},{label:'Campañas de la plaza',value:String(summary.campaigns.length)}]}
   }
   await finding(context,card,section.findingsOnly?'CONCLUSIONES':'HALLAZGOS JUNTO A LOS RESULTADOS')
  }
  sections.push({title:section.title,page:firstPage})
 }
 for(let i=0;i<indexPages;i++) {
  pdf.setPage(i+2);header('Contenido','ÍNDICE CLICABLE')
  sections.slice(i*14,(i+1)*14).forEach((entry,j)=>{
   const x=M+(j>=7?148:0),y=57+(j%7)*14
   text(String(i*14+j+1).padStart(2,'0'),x,y,11,C.orange,'bold')
   lines(entry.title,107,11.5,'bold').slice(0,2).forEach((line,k)=>text(line,x+12,y+k*5,11.5,C.white,'bold'))
   text(String(entry.page),x+128,y,11,C.muted)
   pdf.link(x,y-6,137,13,{pageNumber:entry.page})
  })
 }
 const filename=`Reporte_Pizza_Deprizza_${model.selectedMonth}.pdf`
 const bytes=pdf.output('arraybuffer'),blob=new Blob([bytes],{type:'application/pdf'})
 if(download){const url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
 return {blob,bytes,filename,pageCount:pdf.getNumberOfPages(),sections}
}
