// Store DOM structure rather than pixel coordinates so pins follow responsive layouts.
export function validateInsightTarget(target) {
  if (!target || typeof target.anchor !== 'string' || target.anchor.length > 180
    || !Number.isInteger(target.ordinal) || target.ordinal < 0 || target.ordinal > 999
    || typeof target.path !== 'string' || target.path.length > 1800
    || (target.path && !/^[a-z][a-z0-9-]*:nth-of-type\([1-9]\d{0,3}\)( > [a-z][a-z0-9-]*:nth-of-type\([1-9]\d{0,3}\))*$/.test(target.path))) {
    throw new TypeError('Elemento del hallazgo no válido')
  }
  return { anchor: target.anchor, ordinal: target.ordinal, path: target.path }
}

export function describeInsightTarget(root, element) {
  if (!root?.contains(element) || element === root) return null
  const anchor = element.closest('[data-insight-anchor]')
  const base = anchor && root.contains(anchor) ? anchor : root
  const name = base === root ? '' : base.getAttribute('data-insight-anchor')
  const peers = name ? [...root.querySelectorAll('[data-insight-anchor]')].filter(el => el.getAttribute('data-insight-anchor') === name) : [root]
  const path = []
  for (let current = element; current !== base; current = current.parentElement) {
    if (!current?.parentElement) return null
    const siblings = [...current.parentElement.children].filter(el => el.localName === current.localName)
    path.unshift(`${current.localName}:nth-of-type(${siblings.indexOf(current) + 1})`)
  }
  return validateInsightTarget({ anchor: name, ordinal: peers.indexOf(base), path: path.join(' > ') })
}

export function resolveInsightTarget(root, descriptor) {
  try {
    const target = validateInsightTarget(descriptor)
    const base = target.anchor
      ? [...root.querySelectorAll('[data-insight-anchor]')].filter(el => el.getAttribute('data-insight-anchor') === target.anchor)[target.ordinal]
      : root
    return base ? (target.path ? base.querySelector(`:scope > ${target.path}`) : base) : null
  } catch { return null }
}

export function insightElementLabel(element) {
  const anchor = element.closest('[data-insight-anchor]')
  const text = element.getAttribute('aria-label') || element.getAttribute('title')
    || anchor?.getAttribute('aria-label')
    || anchor?.querySelector('h1,h2,h3')?.textContent
    || anchor?.getAttribute('data-insight-anchor')?.replace(/^(kpi|chart|section|table-row)-/, '')
    || element.textContent || element.getAttribute('alt') || element.localName
  return String(text).replace(/\s+/g, ' ').trim().slice(0, 150) || 'Hallazgo'
}

export function selectableInsightElement(root, target) {
  if (!target?.closest || !root?.contains(target) || target.closest('[data-insight-ui],dialog,.insight-pin')) return null
  // Embedded documents can be annotated as a frame; their private contents stay isolated.
  const element = target.closest('svg') || target
  if (element === root || ['script','style','option'].includes(element.localName)) return null
  const box = element.getBoundingClientRect()
  return box.width > 0 && box.height > 0 ? element : null
}
