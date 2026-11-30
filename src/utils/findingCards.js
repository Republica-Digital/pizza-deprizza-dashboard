// Flat blocks remain compatible with the existing Apps Script storage contract.
export function findingCards(blocks = []) {
  const cards = [], byId = new Map()
  let legacy = null
  for (const block of blocks) {
    let id = block.findingId
    if (!id) {
      if (!legacy) legacy = `legacy-${String(block.id).replace(/[^a-zA-Z0-9_-]/g,'_').slice(0, 80)}`
      id = legacy
    } else legacy = null
    let card = byId.get(id)
    if (!card) { card = { id, title: block.findingTitle || '', blocks: [] }; cards.push(card); byId.set(id, card) }
    card.blocks.push(block)
  }
  return cards
}
export function findingBlocks(cards) {
  return cards.flatMap(card => card.blocks.map(block => ({ ...block, findingId: card.id, findingTitle: card.title })))
}
export function exportFindingBlocks(blocks = []) {
  return findingCards(blocks).flatMap((card,index) => [
    { id: `title-${card.id}`, type: 'h2', text: card.title || `Hallazgo ${index+1}`, color: '#f48416', size: 24, bold: true },
    ...card.blocks.flatMap(block => ['bullet','number'].includes(block.type) ? block.text.split('\n').filter(line=>line.trim()).map((line,i)=>({...block,id:`${block.id}-${i}`,text:line})) : [block]),
  ])
}
