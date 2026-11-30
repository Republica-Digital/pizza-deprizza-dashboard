import {imageReference} from './images.js'
import {validateInsightTarget} from '../src/utils/insightTargets.js'
const fail = message => { const e = new Error(message); e.status = 400; throw e }
const text = (v, max = 20000) => typeof v === 'string' && v.length <= max ? v : fail('Texto no válido o demasiado largo')
export const emptyDocument = () => ({ version: 0, groups: {}, recommendations: [] })
export function validateDocument(input, month) {
  if (!input || !Number.isInteger(input.version) || input.version < 0 || !input.groups || Array.isArray(input.groups)) fail('Documento no válido')
  if (JSON.stringify(input).length > 2500000) fail('El texto del periodo supera 2.5 MB. Las imágenes se guardan por separado.')
  const blocks = rows => {
    if (!Array.isArray(rows) || rows.length > 50) fail('Máximo 50 bloques')
    return rows.map(b => {
      if (!['paragraph','h2','h3','bullet','number','image'].includes(b.type)) fail('Formato no permitido')
      const out = { id: text(b.id,100), type:b.type, text:text(b.text || ''), color:/^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#ffffff', size:[14,16,18,20,24,28,32].includes(b.size) ? b.size : 16, bold:!!b.bold, italic:!!b.italic, underline:!!b.underline }
      if (b.findingId !== undefined) {
        out.findingId = text(b.findingId,100)
        if (!/^[a-zA-Z0-9_-]{1,100}$/.test(out.findingId)) fail('Hallazgo no válido')
        out.findingTitle = text(b.findingTitle || '',150)
      }
      if (b.findingCategory !== undefined) {
        if (!['learning','recommendation'].includes(b.findingCategory)) fail('Categoría no válida')
        out.findingCategory = b.findingCategory
      }
      if (b.type === 'image') {
        if (!imageReference(b.src,month)) fail('Sube la imagen desde el editor del periodo seleccionado.')
        out.src = b.src
      }
      return out
    })
  }
  const entries = Object.entries(input.groups)
  if (entries.length > 120) fail('Máximo 120 puntos de hallazgos por periodo')
  const groups = Object.fromEntries(entries.map(([id,g]) => {
    if (!/^[a-zA-Z0-9/_:.-]{1,240}$/.test(id) || id.includes('..') || ['__proto__','constructor','prototype'].includes(id)) fail('Punto no válido')
    let target
    if (g.target !== undefined) {
      try { target = validateInsightTarget(g.target) } catch { fail('Elemento del hallazgo no válido') }
    }
    return [id,{label:text(g.label,150),blocks:blocks(g.blocks),...(target ? {target} : {})}]
  }))
  return {version:input.version,groups,recommendations:blocks(input.recommendations)}
}
