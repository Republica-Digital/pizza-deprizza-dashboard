// Text summaries integrate with the original Excel report; PDF receives a rich appendix.
import {exportFindingBlocks} from './findingCards.js'
import {recommendationExportSections} from './recommendationGroups.js'
export function editorialRows(document,month) {
  return [
    ...Object.entries(document.groups).filter(([,g])=>g.blocks.length).map(([id,g])=>({mes:month,tipo:'hallazgo',seccion:id.split(':')[0],titulo:g.label,descripcion:exportFindingBlocks(g.blocks).map(b=>b.type==='image'?`[Imagen] ${b.text || ''}`:b.text).join('\n')})),
    ...recommendationExportSections(document.recommendations).map(group=>({mes:month,tipo:group.type,seccion:'conclusiones',titulo:group.label,descripcion:exportFindingBlocks(group.blocks).map(b=>b.type==='image'?`[Imagen] ${b.text || ''}`:b.text).join('\n')})),
  ]
}
export async function appendEditorialPDF(pdf,document,brandName,month) {
  if(!document)return
  const groups=[...Object.values(document.groups).filter(g=>g.blocks.length),...recommendationExportSections(document.recommendations)]
  if(!groups.length)return
  const W=pdf.internal.pageSize.getWidth(),H=pdf.internal.pageSize.getHeight(),M=15
  let y=28
  const page=()=>{pdf.addPage();pdf.setFillColor(237,52,59);pdf.rect(0,0,W,18,'F');pdf.setFont('helvetica','bold');pdf.setFontSize(14);pdf.setTextColor(255);pdf.text('Hallazgos y recomendaciones',M,12);pdf.setFontSize(8);pdf.setTextColor(110);pdf.text(`${brandName} | ${month}`,M,H-8);y=28}
  const room=h=>{if(y+h>H-18)page()}
  page()
  for(const group of groups) {
    room(20);pdf.setTextColor(180,30,40);pdf.setFont('helvetica','bold');pdf.setFontSize(13);pdf.text(group.label,M,y);y+=9
    let n=0
    for(const b of exportFindingBlocks(group.blocks)) {
      if(b.type==='image') {
        const image=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=b.src})
        const canvas=documentOwner().createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0)
        const w=Math.min(W-M*2,130),h=Math.min(85,w*image.naturalHeight/image.naturalWidth),actualW=h*image.naturalWidth/image.naturalHeight
        room(h+12);pdf.addImage(canvas.toDataURL('image/png'),'PNG',M,y,actualW,h);y+=h+5
      }
      if(!b.text)continue
      const heading=['h2','h3'].includes(b.type)
      const size=Math.min(heading?18:14,Math.max(9,b.size*.65)),lineHeight=size*.45
      pdf.setFont('helvetica',b.bold&&b.italic?'bolditalic':b.bold||heading?'bold':b.italic?'italic':'normal');pdf.setFontSize(size)
      // Light editor colors are darkened for readable print on a white page.
      const rgb=b.color.match(/[a-f0-9]{2}/gi)?.map(x=>parseInt(x,16)) || [30,30,30]
      pdf.setTextColor(...(rgb.every(c=>c>180)?[40,40,40]:rgb))
      n=b.type==='number'?n+1:0
      const text=(b.type==='bullet'?'• ':n?`${n}. `:'')+b.text
      for(const line of pdf.splitTextToSize(text,W-M*2)) {room(lineHeight+3);pdf.text(line,M,y);if(b.underline){pdf.setDrawColor(100);pdf.line(M,y+1,Math.min(W-M,M+pdf.getTextWidth(line)),y+1)}y+=lineHeight}
      y+=5
    }
    y+=5
  }
}
const documentOwner=()=>globalThis.document
