// The pin banks are not symmetric. The bottom edge has two more
// terminals than the others. Numbers are in clockwise package coordinates.
export const pins=[[185.5,815,24],[184,812.5,24],[177,823,26],[187.5,816,24]]
  .map(([from,to,count])=>Array.from({length:count},(_,i)=>from+(to-from)*i/(count-1)-500))
