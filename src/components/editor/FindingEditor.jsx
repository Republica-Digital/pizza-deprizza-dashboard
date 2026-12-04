import { api } from './Auth'
import { useRef, useState } from 'react'
import { findingCards, findingBlocks } from '../../utils/findingCards.js'
import { Pagination } from '../ui/Pagination'

export const newBlock = (type = 'paragraph') => ({ id: crypto.randomUUID(), type, text: '', color: '#ffffff', size: 16, bold: false, italic: false, underline: false })
const textStyle = block => ({ '--finding-color': block.color?.toLowerCase() === '#ffffff' ? 'var(--dashboard-fg)' : block.color, color: 'var(--finding-ink, var(--finding-color, var(--dashboard-fg)))', fontSize: `max(.875rem, ${block.size}px)`, fontWeight: block.bold ? 'bold' : undefined, fontStyle: block.italic ? 'italic' : undefined, textDecoration: block.underline ? 'underline' : undefined, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' })

function FindingText({ blocks }) {
  const content = []
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i]
    if (block.type === 'bullet' || block.type === 'number') {
      const type = block.type, items = []
      for (; i < blocks.length && blocks[i].type === type; i++) {
        const item = blocks[i]
        item.text.split('\n').filter(line => line.trim()).forEach((line, index) => items.push(<li key={`${item.id}-${index}`} style={textStyle(item)}>{line}</li>))
      }
      i--
      const Tag = type === 'bullet' ? 'ul' : 'ol'
      content.push(<Tag className="finding-list" key={block.id}>{items}</Tag>)
    } else {
      const Tag = block.type === 'h2' ? 'h2' : block.type === 'h3' ? 'h3' : 'p'
      content.push(<Tag key={block.id} style={textStyle(block)}>{block.text}</Tag>)
    }
  }
  return <div className="finding-text">{content}</div>
}

export function RichBlocks({ blocks = [], itemLabel = 'hallazgo' }) {
  const [page, setPage] = useState(0)
  const cards = findingCards(blocks)
  const pageSize = 3
  const pageCount = Math.max(1, Math.ceil(cards.length / pageSize))
  const visiblePage = Math.min(page, pageCount - 1)
  const first = visiblePage * pageSize
  return <div className="rich-blocks finding-cards">{cards.slice(first, first + pageSize).map((card, index) => {
    const images = card.blocks.filter(block => block.type === 'image')
    const text = card.blocks.filter(block => block.type !== 'image')
    return <article className="finding-card" key={card.id}>
      <header className="finding-card-heading"><span className="finding-number">{first + index + 1}</span><h3>{card.title || `${itemLabel.charAt(0).toUpperCase()+itemLabel.slice(1)} ${first + index + 1}`}</h3></header>
      <div className={`finding-card-body ${images.length ? 'with-images' : ''}`}>
        {images.length > 0 && <div className="finding-images">{images.map(image => <figure key={image.id}><img src={image.src} alt={image.text || card.title || 'Imagen del hallazgo'} loading="lazy" />{image.text && <figcaption>{image.text}</figcaption>}</figure>)}</div>}
        <FindingText blocks={text} />
      </div>
    </article>
  })}<Pagination page={visiblePage} pageCount={pageCount} onChange={setPage} label={`Páginas de ${itemLabel}`} /></div>
}

function ContentEditor({ block, index, onChange, onRemove, disabled, onlyBlock }) {
  const legacyHeading = block.type === 'h2' || block.type === 'h3'
  return <section className="finding-content-editor">
    <div className="format-toolbar">
      <label>Formato<select aria-label={`Formato del contenido ${index + 1}`} value={block.type} onChange={event => onChange({ type: event.target.value })}>
        <option value="paragraph">Párrafo</option><option value="bullet">Viñetas</option><option value="number">Numeración</option>
        {legacyHeading && <option value={block.type}>{block.type === 'h2' ? 'Título anterior' : 'Subtítulo anterior'}</option>}
      </select></label>
      <label>Color<input aria-label={`Color del contenido ${index + 1}`} type="color" value={block.color} onChange={event => onChange({ color: event.target.value })} /></label>
      <label>Tamaño<select value={block.size} onChange={event => onChange({ size: Number(event.target.value) })}>{[14,16,18,20,24,28,32].map(size => <option key={size} value={size}>{size} px</option>)}</select></label>
      {[['bold','Negrita'],['italic','Cursiva'],['underline','Subrayado']].map(([key, label]) => <button type="button" key={key} aria-pressed={block[key]} onClick={() => onChange({ [key]: !block[key] })}>{label}</button>)}
      <button type="button" disabled={disabled || onlyBlock} onClick={onRemove}>Eliminar texto</button>
    </div>
    <label className="sr-only" htmlFor={block.id}>Descripción del hallazgo, contenido {index + 1}</label>
    <textarea id={block.id} rows={4} placeholder={['bullet','number'].includes(block.type) ? 'Escribe un elemento por renglón.' : 'Escribe la descripción del hallazgo.'} value={block.text} onChange={event => onChange({ text: event.target.value })} />
  </section>
}

export function BlockEditor({ blocks, onChange, month, onBusyChange, addLabel = 'Agregar hallazgo', itemLabel = 'hallazgo', maxBlocks = 50 }) {
  const file = useRef(null), uploadCard = useRef(null)
  const [error, setError] = useState(''), [uploading, setUploading] = useState(false)
  const cards = findingCards(blocks)
  const latest = useRef({ cards, onChange, maxBlocks }); latest.current = { cards, onChange, maxBlocks }
  const publish = next => onChange(findingBlocks(next))
  const updateCard = (id, change) => publish(cards.map(card => card.id === id ? { ...card, ...change } : card))
  const updateBlock = (card, id, change) => updateCard(card.id, { blocks: card.blocks.map(block => block.id === id ? { ...block, ...change } : block) })
  const removeBlock = (card, id) => { const remaining = card.blocks.filter(block => block.id !== id); updateCard(card.id, { blocks: remaining.length ? remaining : [newBlock()] }) }
  const moveCard = (index, delta) => { const next = [...cards]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; publish(next) }
  const upload = async event => {
    setError('')
    const image = event.target.files?.[0], cardId = uploadCard.current
    event.target.value = ''
    if (!image) return
    if (!month) { setError('Selecciona un mes antes de subir imágenes.'); return }
    if (!['image/png','image/jpeg','image/webp'].includes(image.type) || image.size > 2000000) { setError('Elige PNG, JPG o WebP de hasta 2 MB.'); return }
    setUploading(true); onBusyChange?.(true)
    try {
      const src = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('No se pudo leer la imagen')); reader.readAsDataURL(image) })
      const uploaded = await api(`action=image&month=${month}`, { method: 'POST', body: JSON.stringify({ src }) })
      const current = latest.current
      if (findingBlocks(current.cards).length >= current.maxBlocks) throw new Error('Se alcanzó el límite de contenido. Elimina un texto o imagen antes de agregar otro.')
      if (!current.cards.some(card => card.id === cardId)) throw new Error('El hallazgo ya no está disponible.')
      current.onChange(findingBlocks(current.cards.map(card => card.id === cardId ? { ...card, blocks: [...card.blocks, { ...newBlock('image'), src: uploaded.src }] } : card)))
    } catch (cause) { setError(cause.message) } finally { setUploading(false); onBusyChange?.(false) }
  }
  return <div className="block-editor finding-editor">
    <p className="editor-help">Cada {itemLabel} tiene su propio título y recuadro. Combina párrafos, viñetas o numeración; si agregas una imagen, aparecerá al lado del texto.</p>
    {cards.map((card, index) => {
      const images = card.blocks.filter(block => block.type === 'image'), text = card.blocks.filter(block => block.type !== 'image')
      return <section className="finding-card finding-edit-card" key={card.id} aria-label={`${itemLabel} ${index + 1}`}>
        <div className="finding-edit-heading"><span className="finding-number">{index + 1}</span><span className="finding-item-label">{itemLabel} {index + 1}</span><div className="finding-card-actions">
          <button type="button" aria-label={`Subir hallazgo ${index + 1}`} disabled={uploading || !index} onClick={() => moveCard(index, -1)}>Subir</button>
          <button type="button" aria-label={`Bajar hallazgo ${index + 1}`} disabled={uploading || index === cards.length - 1} onClick={() => moveCard(index, 1)}>Bajar</button>
          <button type="button" disabled={uploading} onClick={() => publish(cards.filter(item => item.id !== card.id))}>Eliminar {itemLabel}</button>
        </div></div>
        <label className="finding-title-field" htmlFor={`finding-title-${card.id}`}>Título · {itemLabel}<input id={`finding-title-${card.id}`} maxLength={150} value={card.title} placeholder="Escribe un título" onChange={event => updateCard(card.id, { title: event.target.value })} /></label>
        <div className={`finding-card-body ${images.length ? 'with-images' : ''}`}>
          {images.length > 0 && <div className="finding-images">{images.map(image => <figure key={image.id} className="finding-image-editor"><img src={image.src} alt={image.text || 'Vista previa del hallazgo'} /><label htmlFor={image.id}>Pie de imagen (opcional)</label><textarea id={image.id} rows={2} value={image.text} onChange={event => updateBlock(card, image.id, { text: event.target.value })} /><button type="button" disabled={uploading} onClick={() => removeBlock(card, image.id)}>Eliminar imagen</button></figure>)}</div>}
          <div className="finding-text">{text.map((block, contentIndex) => <ContentEditor key={block.id} block={block} index={contentIndex} disabled={uploading} onlyBlock={card.blocks.length === 1} onChange={change => updateBlock(card, block.id, change)} onRemove={() => removeBlock(card, block.id)} />)}</div>
        </div>
        <div className="editor-actions finding-add-content"><button type="button" disabled={uploading || blocks.length >= maxBlocks} onClick={() => updateCard(card.id, { blocks: [...card.blocks, newBlock()] })}>Agregar texto</button><button type="button" disabled={uploading || blocks.length >= maxBlocks} onClick={() => { uploadCard.current = card.id; file.current.click() }}>Agregar imagen</button></div>
      </section>
    })}
    <div className="editor-actions"><button type="button" disabled={uploading || blocks.length >= maxBlocks} onClick={() => publish([...cards, { id: crypto.randomUUID(), title: '', blocks: [newBlock()] }])}>{addLabel}</button>{uploading && <span role="status">Subiendo imagen…</span>}</div>
    <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={upload} />
    {error && <p role="alert">{error}</p>}
    <details><summary>Vista previa</summary><RichBlocks blocks={blocks} itemLabel={itemLabel} /></details>
  </div>
}
