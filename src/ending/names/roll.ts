import type {Kit,Step} from '../station.ts'
import {rows as sources} from '../after/sources.ts'
import recordings from '../after/recordings.json' with {type:'json'}
import book from '../after/writers.json' with {type:'json'}
import {print,sheet,widthOf,type Print,type Row,type Sheet,type Styles} from '../year/glyphs.ts'
import {cream,gold} from '../year/letters.ts'
import {sat} from '../../stage/math.ts'
import {edges,heading} from './cards.ts'

// The roll of credits. It says what the page says under Sources, and is made from
// the same lists, so the two can never differ: whoever is added there appears
// here. Nothing is typed twice.
export interface Run{text:string,name:boolean}
export interface Part{role:string,runs:Run[],lists:{role:string,names:string[]}[]}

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
// By name, and at the end what has no author's name.
const nameless=/^(An |Anonymous|Traditional)|Bible$|liturgy$|Vulgate$/
const sorted=(names:string[])=>[...new Set(names)].sort((a,b)=>Number(nameless.test(a))-Number(nameless.test(b))||a.localeCompare(b,'en',{sensitivity:'base'}))
export const recordists=sorted((recordings as string[][]).flatMap(r=>r[1].split(' and ')))
export const writers=sorted((book as {writers:string[][]}).writers.map(w=>w[0]))
export const typefaces=sorted((book as {fonts:string[][]}).fonts.map(f=>f[0]))
export const parts:Part[]=sources.filter(([role])=>!onCards.includes(role)).map(([role,html])=>({role,runs:parse(html),
  lists:html.includes('data-writers')?[{role:'Writers',names:writers},{role:'Handwriting typefaces',names:typefaces}]:[]}))
{
  const people=new Set((recordings as string[][]).map(r=>r[1])).size,after=parts.findIndex(p=>p.role==='Humpback whales')
  parts.splice(after<0?parts.length:after+1,0,{role:'Field recordings',lists:[{role:'',names:recordists}],
    runs:[{text:recordings.length+' recordings by '+people+' people on ',name:false},{text:'Freesound',name:true},{text:' and ',name:false},{text:'BigSoundBank',name:true},{text:', all CC0 1.0',name:false}]})
}
export const spoken=(p:Part)=>p.role+': '+p.runs.map(r=>r.text).join('')+p.lists.map(l=>(/[.]$/.test(p.runs.at(-1)!.text)?' ':'. ')+(l.role?l.role+': ':'')+l.names.join(', ')).join('')

// Sizes in units of the picture, as on the cards.
const looks={
  wide:{role:17.5,name:23,text:19.5,list:16.2,line:30.5,row:24.5,gap:46,across:880,half:500,lists:1150},
  phone:{role:14,name:16,text:14.2,list:13.8,line:21.5,row:21,gap:32,across:348,half:0,lists:350}
}
const stylesFor=(phone:boolean):Styles=>{
  const q=looks[phone?'phone':'wide']
  return {role:{font:'500 Jet',size:q.role,ink:gold},name:{font:'700 Gotham',size:q.name,ink:cream},text:{font:'500 Work',size:q.text,ink:'#c9c7bd'},list:{font:'700 Gotham',size:q.list,ink:cream},dot:{font:'700 Gotham',size:q.list,ink:'#a98a4e'}}
}
// The heading of a list, and where the list ends.
interface Pin{row:Row,end:number}
interface Word{text:string,style:string,wide:number,space:number}
// Everything in units, from the top of the roll down.
export function* place(phone:boolean,now=true):Generator<Step,{rows:Row[],high:number,pins:Pin[]}>{
  const q=looks[phone?'phone':'wide'],styles=stylesFor(phone),rows:Row[]=[],pins:Pin[]=[]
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
  // number with the word before it.
  const glue=(list:Word[])=>{
    const out:Word[][]=[];let open=false
    list.forEach((w,i)=>{
      if(open)out[out.length-1].push(w);else out.push([w])
      open=w.space===0||/^\d/.test(list[i+1]?.text??'')||/^(CC|by|“)$/.test(w.text)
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
  const list=(names:string[],y:number)=>{
    if(phone){
      const dot=wide('dot',' · '),items=names.map(text=>({text,style:'list',wide:wide('list',text),space:dot}))
      for(const line of wrap(items,q.lists)){
        const all=line.reduce((s,w,i)=>s+w.wide+(i<line.length-1?dot:0),0);let x=-all/2
        line.forEach((w,i)=>{rows.push({text:w.text,style:'list',x,y});x+=w.wide;if(i<line.length-1)rows.push({text:'·',style:'dot',x:x+dot/2,y,align:'center'});x+=dot})
        y+=q.row
      }
      return y
    }
    // As many even columns as the names allow. Whoever needs more room than a
    // column has comes last, on a line of his own.
    const widths=names.map(n=>wide('list',n)).sort((a,b)=>a-b),usual=widths[Math.floor(widths.length*.9)-1],columns=Math.min(6,Math.max(3,Math.floor(q.lists/(usual+30)))),pitch=q.lists/columns
    const own=names.filter(n=>!nameless.test(n)),fits=own.filter(n=>wide('list',n)<pitch-18),long=[...own.filter(n=>!fits.includes(n)),...names.filter(n=>nameless.test(n))],last=fits.length%columns
    fits.forEach((text,i)=>{
      const r=Math.floor(i/columns),here=r===Math.floor(fits.length/columns)&&last?last:columns
      rows.push({text,style:'list',x:(i%columns-(here-1)/2)*pitch,y:y+r*q.row,align:'center'})
    })
    y+=Math.ceil(fits.length/columns)*q.row
    if(long.length)y=put(wrap(long.map(text=>({text,style:'list',wide:wide('list',text),space:44})),q.lists),0,y,q.row)
    return y
  }
  let y=q.role
  const blocks=parts.map(p=>({p,small:!phone&&!p.lists.length&&paragraph(p,q.half).length<=2}))
  if(!now)yield 'work'
  for(let i=0;i<blocks.length;i++){
    const {p,small}=blocks[i],pair=small&&blocks[i+1]?.small?blocks[i+1].p:undefined
    const title=(text:string,x:number,y:number)=>{const row:Row={text,style:'role',x,y,align:'center'};if(p.lists.length){const last=pins[pins.length-1];if(last)last.end=Math.min(last.end,y);pins.push({row,end:1e9})}else rows.push(row)}
    const one=(p:Part,cx:number,limit:number)=>{title(p.role,cx,y);return put(paragraph(p,limit),cx,y+q.line*1.12,q.line)}
    if(pair){const a=one(p,-q.lists/4,q.half),b=one(pair,q.lists/4,q.half);y=Math.max(a,b);i++}
    else y=one(p,0,q.across)
    for(const l of p.lists){
      // The first list is headed by its section, the others by themselves.
      y+=l.role?q.gap*.55:q.line*.32
      if(l.role){title(l.role,0,y+q.line*.1);y+=q.line*1.5}
      if(!now)yield 'work'
      y=list(l.names,y);pins[pins.length-1].end=y-q.row
    }
    y+=q.gap-q.line+q.role
    if(!now)yield 'work'
  }
  return {rows,high:y-q.gap,pins}
}
export interface Rolling{
  readonly meshes:Print['mesh'][]
  // How far it has come at `t`, in pixels. The last card before it goes along.
  up(t:number):number
  // In units of the picture, a second.
  readonly speed:number
  set(t:number):void
  dispose():void
}
// It runs from `from` to `to`; its first line begins `below` pixels from the top.
export function* rolling(kit:Kit,w:number,h:number,u:number,below:number,from:number,to:number,now:boolean):Generator<Step,Rolling>{
  const phone=w<h,styles=stylesFor(phone),{rows,high,pins}=yield* place(phone,now)
  const letters:Record<string,Set<string>>={}
  for(const r of [...rows,...pins.map(p=>p.row)])for(const c of r.text)(letters[r.style]??=new Set()).add(c)
  const on:Sheet=yield* sheet(kit,styles,letters,u,now)
  // The station may be dropped before the roll is ready.
  const prints:Print[]=[];let ready=false
  try{
    if(!now)yield 'work'
    for(const list of [rows,...pins.map(p=>[p.row])]){
      const one=print(kit,on,list.reduce((n,r)=>n+[...r.text].length,0),w,h);prints.push(one)
      one.put(list.map(r=>({...r,x:w/2+r.x*u,y:below+r.y*u})))
    }
    if(!now)yield 'work'
    ready=true
  }finally{if(!ready){for(const p of prints)p.dispose();on.dispose()}}
  const edge=edges(phone).map(e=>e*h) as [number,number,number,number],start=1.8,way=below+high*u-edge[0],speed=way/(to-from-start/2)
  const up=(t:number)=>{const s=Math.max(0,t-from);return s<start?speed*s*s/(2*start):speed*(s-start/2)}
  // A heading goes up with its list, waits at the top, and leaves with the last name.
  const high1=heading*h,top=[0,h*.028,edge[2],edge[3]] as const,follow=(phone?28:33)*u
  return {meshes:prints.map(p=>p.mesh),up,speed:speed/u,
    set(t){
      const show=t<to+.2?sat((t-from+.9)/.8):0,gone=up(t);prints[0].set(show,gone,edge)
      pins.forEach(({row,end},i)=>{
        const own=below+row.y*u,last=below+end*u-gone
        prints[i+1].set(show,own-Math.min(Math.max(own-gone,high1),last-follow),top)
      })
    },
    dispose(){for(const p of prints)p.dispose();on.dispose()}}
}
