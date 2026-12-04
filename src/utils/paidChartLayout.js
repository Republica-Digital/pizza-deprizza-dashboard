export function paidChartPageSize(width) {
  if(!width||width>=620)return 9
  return width<420?3:6
}
// Preserve full labels, including long campaign names, without angled text.
export function paidCategoryLines(value,maxChars=12) {
  const limit=Math.max(4,maxChars)
  const words=String(value??'').trim().split(/\s+/).filter(Boolean)
  const lines=[]
  for(const word of words){
    if(lines.length&&`${lines.at(-1)} ${word}`.length<=limit)lines[lines.length-1]+=` ${word}`
    else {
      let rest=word
      while(rest.length>Math.max(limit,12)){lines.push(rest.slice(0,limit));rest=rest.slice(limit)}
      if(rest)lines.push(rest)
    }
  }
  return lines.length?lines:['']
}
