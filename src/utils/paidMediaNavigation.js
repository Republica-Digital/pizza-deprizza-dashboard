// The selected leaf drives the detail, while its siblings remain in the chart.
// General view compares the first dimension. Opening a parent compares its children.
export function paidNavigation(objective,nodes,selection={}) {
  const primary=nodes.find(node=>node.key===selection.primary)||null
  const secondary=primary?.children.find(node=>node.key===selection.secondary)||null
  const chartNodes=primary?.children.length ? primary.children : nodes
  const current=secondary||primary||objective
  const chartKey=secondary?.key || (primary&&!primary.children.length ? primary.key : null)
  const dimension=chartNodes[0]?.dimension
  const scope=primary?.children.length ? primary.label : dimension==='place'?'Todas las plazas':'Todos los tipos de campaña'
  const path=[objective.key,...[primary,secondary].filter(Boolean).map(node=>`${node.dimension}:${node.key}`)].join('/')
  return {primary,secondary,current,chartNodes,chartKey,scope,path,
    breadcrumbs:[objective.label,...[primary,secondary].filter(Boolean).map(node=>node.label)]}
}
