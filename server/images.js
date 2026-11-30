import {createHash} from 'node:crypto'
export const MAX_IMAGE_BYTES = 2000000
export function imageData(src) {
  const match = /^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(src || '')
  if(!match) throw Object.assign(new Error('Elige una imagen PNG, JPG o WebP.'),{status:400})
  const bytes=Buffer.from(match[2],'base64')
  const valid=match[1]==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):match[1]==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP'
  if(!valid || bytes.length>MAX_IMAGE_BYTES) throw Object.assign(new Error('Imagen no válida o mayor a 2 MB.'),{status:400})
  return {bytes,mime:`image/${match[1]}`,base64:bytes.toString('base64'),id:createHash('sha256').update(bytes).digest('hex')}
}
export function imageURL(month,id) {return `/api?action=image&month=${month}&id=${id}`}
export function imageReference(src,month) {
  const match=/^\/api\?action=image&month=(\d{4}-(?:0[1-9]|1[0-2]))&id=([a-f0-9]{64})$/.exec(src || '')
  return match && (!month || match[1]===month) ? {month:match[1],id:match[2]} : null
}
