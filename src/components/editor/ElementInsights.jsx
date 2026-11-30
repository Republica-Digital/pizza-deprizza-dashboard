import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Lightbulb } from 'lucide-react'
import { insightElementLabel, resolveInsightTarget, selectableInsightElement } from '../../utils/insightTargets.js'

export function ElementPicker({ onSelect, onCancel }) {
  const [hover, setHover] = useState(null)
  const current = useRef(null)
  useEffect(() => {
    const root = document.querySelector('[data-insight-surface]')
    if (!root) { onCancel(); return }
    document.body.classList.add('insight-picking')
    const update = element => {
      current.current = element
      setHover(element ? { box: element.getBoundingClientRect(), label: insightElementLabel(element) } : null)
    }
    const move = event => {
      const element = selectableInsightElement(root, event.target)
      if (element !== current.current) update(element)
    }
    const block = event => {
      if (root.contains(event.target) && !event.target.closest('[data-insight-ui]')) {
        event.preventDefault(); event.stopImmediatePropagation()
      }
    }
    const choose = event => {
      const element = selectableInsightElement(root, event.target)
      block(event)
      if (element) onSelect(root, element)
    }
    const key = event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); onCancel() }
      else if (['Enter',' '].includes(event.key) && current.current && !event.target.closest('[data-insight-ui]')) {
        event.preventDefault(); event.stopImmediatePropagation(); onSelect(root, current.current)
      }
    }
    const reposition = () => { if (current.current) update(current.current) }
    document.addEventListener('pointermove', move, true)
    document.addEventListener('focusin', move, true)
    document.addEventListener('pointerdown', block, true)
    document.addEventListener('pointerup', block, true)
    document.addEventListener('click', choose, true)
    document.addEventListener('keydown', key, true)
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
    return () => {
      document.body.classList.remove('insight-picking')
      document.removeEventListener('pointermove', move, true)
      document.removeEventListener('focusin', move, true)
      document.removeEventListener('pointerdown', block, true)
      document.removeEventListener('pointerup', block, true)
      document.removeEventListener('click', choose, true)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('scroll', reposition, true)
      window.removeEventListener('resize', reposition)
    }
  }, [onSelect, onCancel])
  return createPortal(<>
    {hover && <div className="insight-selection-box" style={{ top: hover.box.top, left: hover.box.left, width: hover.box.width, height: hover.box.height }} />}
    <div data-insight-ui className="insight-selection-help" role="status">
      <span>{hover ? `Seleccionar: ${hover.label}` : 'Señala y haz clic en el elemento al que quieres agregar el hallazgo.'}</span>
      <button type="button" onClick={onCancel}>Cancelar · Esc</button>
    </div>
  </>, document.body)
}

export function AnchoredPins({ groups, canEdit, onOpen, onMissing }) {
  const [positions, setPositions] = useState([])
  useEffect(() => {
    const root = document.querySelector('[data-insight-surface]')
    if (!root) return
    let frame
    const measure = () => {
      const missing = [], pins = []
      for (const [id, group] of groups) {
        const element = resolveInsightTarget(root, group.target)
        const rect = element?.getBoundingClientRect()
        if (!rect || !element.getClientRects().length || rect.width <= 0 || rect.height <= 0) { missing.push(id); continue }
        if (rect.bottom <= 0 || rect.top >= innerHeight || rect.right <= 0 || rect.left >= innerWidth) continue
        // Keep a pin out of a scroll container's clipped area.
        const visible = { left: Math.max(0, rect.left), right: Math.min(innerWidth, rect.right), top: Math.max(0, rect.top), bottom: Math.min(innerHeight, rect.bottom) }
        for (let parent = element.parentElement; parent && parent !== root; parent = parent.parentElement) {
          if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(parent).overflow)) {
            const box = parent.getBoundingClientRect()
            visible.left = Math.max(visible.left, box.left); visible.right = Math.min(visible.right, box.right)
            visible.top = Math.max(visible.top, box.top); visible.bottom = Math.min(visible.bottom, box.bottom)
          }
        }
        if (visible.right > visible.left && visible.bottom > visible.top) pins.push({ id, label: group.label, top: Math.max(4, visible.top + 3), left: Math.max(4, visible.left, visible.right - 34) })
      }
      setPositions(pins); onMissing(missing)
    }
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure) }
    const observer = new MutationObserver(schedule)
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['style','class','hidden'] })
    const resize = new ResizeObserver(schedule)
    resize.observe(root)
    groups.forEach(([, group]) => { const element = resolveInsightTarget(root, group.target); if (element) resize.observe(element) })
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    schedule()
    return () => { observer.disconnect(); resize.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule, true); window.removeEventListener('resize', schedule) }
  }, [groups, onMissing])
  return createPortal(<div data-insight-ui className="anchored-insights">{positions.map(pin => <button
    type="button" key={pin.id} className="insight-pin has-notes anchored-insight-pin"
    style={{ top: pin.top, left: pin.left }} title={`${canEdit ? 'Editar' : 'Ver'} hallazgos: ${pin.label}`}
    aria-label={`${canEdit ? 'Editar' : 'Ver'} hallazgos: ${pin.label}`} onClick={() => onOpen(pin.id)}
  ><Lightbulb size={18} /></button>)}</div>, document.body)
}
