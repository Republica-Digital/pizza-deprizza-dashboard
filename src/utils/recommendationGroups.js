import {findingCards} from './findingCards.js'

export const RECOMMENDATION_CATEGORIES = ['learning','recommendation']

export function recommendationGroups(blocks = []) {
  const groups = { learning: [], recommendation: [] }
  for (const card of findingCards(blocks)) {
    // Earlier comments stay visible without guessing their intended meaning.
    const category = card.blocks[0]?.findingCategory === 'recommendation' ? 'recommendation' : 'learning'
    groups[category].push(...card.blocks)
  }
  return groups
}

export function mergeRecommendationGroup(current, category, replacement) {
  if (!RECOMMENDATION_CATEGORIES.includes(category)) throw new TypeError('Categoría no válida')
  const groups = recommendationGroups(current)
  groups[category] = replacement.map(block => ({ ...block, findingCategory: category }))
  return [...groups.learning, ...groups.recommendation]
}

export function recommendationExportSections(blocks = []) {
  const groups=recommendationGroups(blocks)
  return [
    {type:'aprendizaje',label:'Aprendizajes',blocks:groups.learning},
    {type:'recomendacion',label:'Recomendaciones',blocks:groups.recommendation},
  ].filter(group=>group.blocks.length)
}
