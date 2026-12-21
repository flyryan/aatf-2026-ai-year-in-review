// A feature can supply its own captions without a regular headline card.
// The printable rows only need a card when they include verse.
export function printFields(chapter,shots,guide,captions){
  const rows=shots.map(({id})=>({section:guide[id].section,poem:captions[id]?.poem}))
  if(rows.some(row=>row.section))return rows

  // With no authored sections, leave room for the longer descriptions.
  // Balance the pages and include the full span of overlapping stories.
  const pages=Math.ceil(rows.length/4)
  for(let i=0;i<pages;i++){
    const start=Math.round(i*rows.length/pages),end=Math.round((i+1)*rows.length/pages)
    const days=shots.slice(start,end).flatMap(s=>String(s.day).split('–').map(Number))
    if(!days.every(day=>Number.isInteger(day)&&day>0&&day<=31))throw Error('Check dates for '+shots[start].id)
    const first=Math.min(...days),last=Math.max(...days)
    rows[start].section=chapter+' '+first+(first===last?'':'–'+last)
  }
  return rows
}
