import type {Kit,Step} from '../station.ts'
import {field,rows as sources} from '../after/sources.ts'
import {print,sheet,widthOf,type Print,type Row,type Sheet,type Styles} from '../year/glyphs.ts'
import {cream,gold} from '../year/letters.ts'
import {sat,smooth} from '../../stage/math.ts'
import {upright} from '../shape.ts'
import {edges,roll} from './cards.ts'

// The roll of credits. It has every row that the page has under Sources, and is made
// from the same list, so whoever is added there appears here. Where a row has a short
// form, it says that. Who made each recording, each writer and each handwriting
// typeface stand under Sources alone.
export interface Run{text:string,name:boolean}
export interface Part{role:string,runs:Run[]}

// These stand on the cards before and after the roll.
export const onCards=['Every story','Idea, choice of stories, direction, final word','Film, code, animation and score','“The City That Answered”','“Fourteen Lines”',
  'Paintings','Motion studies','Camera plans, windmill mechanism, whale']
// Names that have no link of their own, and links that are no names.
const alsoNames=/(Wilkins|Seetharaman|Wahl|Pardo|thepok|Biodiversity Heritage Library|Wikimedia Commons|Gotham)/,licence=/^(CC|MIT|SIL|Apache)/
const read=(s:string)=>s.replace(/&lt;/g,'<').replace(/&quot;/g,'"').replace(/&amp;/g,'&')
export function parse(html:string):Run[]{
  const out:Run[]=[],add=(text:string,name:boolean)=>{const last=out[out.length-1];if(!text)return;if(last&&last.name===name)last.text+=text;else out.push({text,name})}
  html.replace(/<\/?span[^>]*>/g,'').split(/(<a [^>]*>.*?<\/a>)/).forEach(piece=>{
    const link=/^<a [^>]*>(.*)<\/a>$/.exec(piece)
    if(link)return add(read(link[1]),!licence.test(link[1]))
    read(piece).split(alsoNames).forEach((s,i)=>add(s,i%2===1))
  })
  // One phrase needs no full stop.
  const last=out[out.length-1],all=out.map(r=>r.text).join('')
  if(last&&/^[^.]*(\d\.\d)?[^.]*\.$/.test(all)&&!last.name)last.text=last.text.slice(0,-1)
  return out.filter(r=>r.text)
}
export const parts:Part[]=sources.filter(([role])=>!onCards.includes(role)).flatMap(row=>row[0]==='Humpback whales'?[row,field]:[row]).map(([role,who,short]:readonly [string,string,string?])=>({role,runs:parse(short??who)}))
// The last line, on the screen only: it says where all the others are.
export const closing='Every recording, work and typeface is named under Sources.'
export const spoken=(p:Part)=>p.role+': '+p.runs.map(r=>r.text).join('')
export const said=[...parts.map(spoken),closing]

// Sizes in units of the picture, as on the cards.
const looks={
  wide:{role:17.5,name:23,text:19.5,line:30.5,gap:46,across:880,half:500,beside:287.5},
  phone:{role:14,name:16,text:14.2,line:21.5,gap:32,across:348,half:0,beside:0}
}
const stylesFor=(phone:boolean):Styles=>{
  const q=looks[phone?'phone':'wide']
  return {role:{font:'500 Jet',size:q.role,ink:gold},name:{font:'700 Gotham',size:q.name,ink:cream},text:{font:'500 Work',size:q.text,ink:'#c9c7bd'}}
}
interface Word{text:string,style:string,wide:number,space:number}
// Everything in units, from the top of the roll down.
export function* place(phone:boolean,now=true):Generator<Step,{rows:Row[],high:number}>{
  const q=looks[phone?'phone':'wide'],styles=stylesFor(phone),rows:Row[]=[]
  const wide=(style:string,text:string)=>widthOf(styles[style].font,text)*styles[style].size
  // Words fill a line, and all lines of a paragraph come out about even.
  const wrap=(words:Word[],limit:number)=>{
    const fill=(limit:number)=>{
      const lines:Word[][]=[[]];let x=0
      for(const w of words){const line=lines[lines.length-1];if(line.length&&x+w.wide>limit){lines.push([w]);x=w.wide+w.space}else{line.push(w);x+=w.wide+w.space}}
      return lines
    }
    let best=fill(limit)
    for(let k=.97;k>.45;k-=.03){const next=fill(limit*k);if(next.length>best.length)break;best=next}
    return best
  }
  const words=(runs:Run[])=>{
    const out:Word[]=[]
    for(const r of runs){
      const style=r.name?'name':'text',space=wide('text',' ')*1.02
      r.text.split(/( )/).forEach(s=>{
        if(s===' '){if(out.length)out[out.length-1].space=space;return}
        if(s)out.push({text:s,style,wide:wide(style,s),space:0})
      })
    }
    return out
  }
  // What has no space between it stays together, a name and its comma. So does a
  // number with the word before it, and the name of a licence.
  const glue=(list:Word[])=>{
    const out:Word[][]=[],one=new Set<number>();let open=false
    list.forEach((w,i)=>{if(w.text==='License')for(let k=i-1;k>=0&&/^[A-Z]\w*$/.test(list[k].text);k--)one.add(k)})
    list.forEach((w,i)=>{
      if(open)out[out.length-1].push(w);else out.push([w])
      open=w.space===0||one.has(i)||/^\d/.test(list[i+1]?.text??'')||/^(CC|by|“)$/.test(w.text)
    })
    return out
  }
  const put=(lines:Word[][],cx:number,y:number,step:number)=>{
    for(const line of lines){
      const all=line.reduce((s,w,i)=>s+w.wide+(i<line.length-1?w.space:0),0);let x=cx-all/2
      for(const w of line){rows.push({text:w.text,style:w.style,x,y});x+=w.wide+w.space}
      y+=step
    }
    return y
  }
  const paragraph=(p:Part,limit:number)=>{
    const groups=glue(words(p.runs)),whole=groups.map(g=>({text:'',style:'',wide:g.reduce((s,w)=>s+w.wide,0),space:g[g.length-1].space}))
    let i=0;return wrap(whole,limit).map(line=>line.flatMap(()=>groups[i++]))
  }
  let y=q.role
  const blocks=parts.map(p=>({p,small:!phone&&paragraph(p,q.half).length<=2}))
  if(!now)yield 'work'
  for(let i=0;i<blocks.length;i++){
    const {p,small}=blocks[i],pair=small&&blocks[i+1]?.small?blocks[i+1].p:undefined
    const one=(p:Part,cx:number,limit:number)=>{rows.push({text:p.role,style:'role',x:cx,y,align:'center'});return put(paragraph(p,limit),cx,y+q.line*1.12,q.line)}
    if(pair){const a=one(p,-q.beside,q.half),b=one(pair,q.beside,q.half);y=Math.max(a,b);i++}
    else y=one(p,0,q.across)
    y+=q.gap-q.line+q.role
    if(!now)yield 'work'
  }
  // As far from the last credit as every other, but without a heading.
  return {rows,high:put(paragraph({role:'',runs:[{text:closing,name:false}]},q.across),0,y,q.line)-q.line+q.role}
}
// The way of the roll, in pixels: its first line begins `below` from the top of the
// picture, and its last one ends at `rest`. `up` says how far it has come.
export function course(below:number,high:number,u:number,h:number){
  const start=1.8,way=below+high*u-roll.rest*h,speed=way/(roll.to-roll.from-start/2)
  return {way,speed,up:(t:number)=>{const s=Math.max(0,t-roll.from);return s<start?speed*s*s/(2*start):speed*(s-start/2)}}
}
// Without motion it stands still, page by page: from when, and which moment it shows.
// The steps are so short that every credit is whole on one of them, with its heading.
const pages=4
export const stops=Array.from({length:pages},(_,i)=>[roll.from+i/pages*(roll.to-roll.from),roll.from+.9+(i+1)*.2*(roll.to-roll.from-.9)] as const)
export interface Rolling{
  readonly mesh:Print['mesh']
  // How far it has come at `t`, in pixels. The last card before it goes along.
  up(t:number):number
  // In units of the picture, a second.
  readonly speed:number
  set(t:number):void
  dispose():void
}
// What is still there at the end goes as the next card comes.
export function* rolling(kit:Kit,w:number,h:number,u:number,below:number,now:boolean):Generator<Step,Rolling>{
  const phone=upright(w,h),styles=stylesFor(phone),{rows,high}=yield* place(phone,now)
  const letters:Record<string,Set<string>>={}
  for(const r of rows)for(const c of r.text)(letters[r.style]??=new Set()).add(c)
  const on:Sheet=yield* sheet(kit,styles,letters,u,now)
  // The station may be dropped before the roll is ready.
  let one:Print|undefined,ready=false
  try{
    if(!now)yield 'work'
    one=print(kit,on,rows.reduce((n,r)=>n+[...r.text].length,0),w,h)
    one.put(rows.map(r=>({...r,x:w/2+r.x*u,y:below+r.y*u})))
    if(!now)yield 'work'
    ready=true
  }finally{if(!ready){one?.dispose();on.dispose()}}
  const text=one
  const edge=edges(phone).map(e=>e*h) as [number,number,number,number],{speed,up}=course(below,high,u,h),{from,to}=roll
  return {mesh:text.mesh,up,speed:speed/u,
    set(t){text.set(sat((t-from+.9)/.8)*(1-smooth(to-.45,to-.13,t)),up(t),edge)},
    dispose(){text.dispose();on.dispose()}}
}
