const finite = value => typeof value === 'number' && Number.isFinite(value) ? value : null
export function paidChartSeries(nodes, metric = 'result') {
  const field = ['result','spend','fulfillment','cost'].includes(metric) ? metric : 'result'
  const goalField = field === 'result' ? 'target' : field === 'spend' ? 'budget' : null
  const rows = nodes.map(node=>({
    key:node.key,label:node.label,value:finite(node[field]),
    goal:goalField ? finite(node[goalField]) : null,
  }))
  const showGoal = goalField !== null && rows.some(row=>row.goal!==null)
  const max=Math.max(0,...rows.flatMap(row=>[row.value??0,row.goal??0]))
  return {rows,field,showGoal,
    hasData:rows.some(row=>row.value!==null || row.goal!==null),
    max:max||1,
  }
}
