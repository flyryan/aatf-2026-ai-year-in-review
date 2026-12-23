import {type BuildingId} from '../api.ts'

// Everything the page says. Millimetres, on a page turned on its side.
export const titles:Record<BuildingId,string>={home:'The house on the hill',school:'The school',bakery:'The bakery',cottage0:'The plum cottage',
  cottage1:'The small red cottage',cottage2:'The teal cottage',cottage3:'The tall gold cottage',cottage4:'The gold cottage',cottage5:'The red cottage'}
export const credit='From Fourteen Lines, by Claude Opus 5.6. 2026.aatf.ai'
export const key=['Cut','Fold away from you','Fold towards you']
export const steps=(id:BuildingId)=>[
  'Print this page at full size on thick paper. Cut along the solid lines.',
  'Crease every fold. The strips below the roof fold flat behind it. Glue them there.',
  'Glue each tab behind the edge that has the same number. Close the floor last.',
  'Make up the small pieces the same way.',
  id==='school'?'Glue them on their numbers, 12 and 16 under the lid. Fold the pole round the flag and stand it in the spire.':'Glue them on their numbers. Fold the tab behind the door, and it opens.'
]
export const size={title:7,body:3.3,credit:2.8,line:4.5}
// Work Sans needs about this much of its size for each letter.
const each=.48
function wrap(text:string,wide:number){
  const lines:string[]=[]
  for(const word of text.split(' ')){
    const last=lines[lines.length-1]
    if(last!==undefined&&(last.length+1+word.length)*size.body*each<=wide)lines[lines.length-1]=last+' '+word
    else lines.push(word)
  }
  return lines
}
export type Row={text:string,x:number,y:number,kind:'title'|'part'|'step'|'number'|'key'|'credit',line?:number,letter?:string}
export type Block={w:number,h:number,rows:Row[]}
// The same words set in columns of different widths. The page takes the one
// that leaves the building largest.
export function block(id:BuildingId,wide:number,names:{letter:string,text:string}[]):Block{
  const rows:Row[]=[{text:titles[id],x:0,y:5.4,kind:'title'}]
  let y=12.6,x=0
  for(const {letter,text} of names){
    const long=4.6+text.length*size.body*each+4
    if(x&&x+long-4>wide){x=0;y+=size.line+.4}
    rows.push({text,letter,x,y,kind:'part'});x+=long
  }
  x=0;y+=size.line+1.4
  key.forEach((text,i)=>{
    const long=11+text.length*size.body*each+5
    if(x&&x+long-5>wide){x=0;y+=size.line}
    rows.push({text,x,y,kind:'key',line:i});x+=long
  })
  y+=size.line+1.4
  steps(id).forEach((text,i)=>{
    rows.push({text:String(i+1),x:0,y,kind:'number'})
    for(const line of wrap(text,wide-5)){rows.push({text:line,x:5,y,kind:'step'});y+=size.line}
    y+=.7
  })
  rows.push({text:credit,x:0,y:y+1,kind:'credit'})
  return {w:wide,h:y+2,rows}
}
export const widths=[158,140,122,108,96,86,78,68,60,52]
