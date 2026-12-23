// Who wrote the line under a point of the paper town. The boxes come from the
// layout of the scans themselves: node tools/opus/writing.mjs --layout
//
// u runs right and v runs down the published image, 0 to 1. The town's shader
// measures upwards, so a point it reads at st is u=fract(st.x), v=1-fract(st.y).
import {resource} from '../overture/stream.ts'

export type Tile='hill'|'home'|'roof'|'tree'|'water'|'moon'
export type Written={id:string,text:string,lang:string,author:string,title:string,year:string,source:string,
  // The language's name, which way the line runs, and what it says when it isn't in English.
  language:string,dir:'ltr'|'rtl',english?:string}
// x and y are the middle of the box, w and h its full size, all in image widths.
// rot is in radians, clockwise as seen on the image.
export type Box={x:number,y:number,w:number,h:number,rot:number}
export type Writers={at(tile:Tile,u:number,v:number):Written|undefined,box(tile:Tile,id:string,u:number,v:number):Box|undefined}
type Row=[line:number,x:number,y:number,w:number,h:number,rot:number,middle:number,half:number]
export type Who={lines:(Omit<Written,'language'|'dir'>&{dir?:'rtl'})[],tiles:Record<Tile,{scan:string,row:number,boxes:Row[]}>}

export const languages:Record<string,string>={
  ar:'Arabic',bn:'Bengali',cy:'Welsh',de:'German',en:'English',enm:'Middle English',es:'Spanish',fa:'Persian',fr:'French',
  gl:'Galician',grc:'Ancient Greek',he:'Hebrew',hu:'Hungarian',it:'Italian',ja:'Japanese',ko:'Korean',la:'Latin',
  lzh:'Classical Chinese',pl:'Polish',pt:'Portuguese',ru:'Russian',sa:'Sanskrit',sv:'Swedish',ta:'Tamil',tr:'Turkish',
  uk:'Ukrainian',vi:'Vietnamese','zh-Hant':'Chinese'
}

// Two scans were bent after they were written: the river into waves, the moon
// into a ball. This is where a point of the picture was on the straight page,
// with the same numbers as tools/opus/writing.mjs.
const {sin,cos,abs,max,min,hypot,round}=Math,turn=2*Math.PI,px=1/1024,rim=498*px
export const straight=(tile:Tile,u:number,v:number):[number,number]=>{
  if(tile==='water')return[u+3*px*sin(turn*(3*v+u)),v+11*px*sin(turn*2*u+sin(turn*v)*1.3)+4.5*px*sin(turn*(5*u+2*v))]
  if(tile==='moon'){const x=(u-.5)/rim;return[u,.5+(v-.5)/Math.sqrt(max(.1,1-.42*x*x))]}
  return[u,v]
}
// And back, by asking again from a little closer each time.
export const bent=(tile:Tile,u:number,v:number):[number,number]=>{
  if(tile!=='water'&&tile!=='moon')return[u,v]
  let x=u,y=v
  for(let i=0;i<20;i++){const [a,b]=straight(tile,x,y);x+=u-a;y+=v-b}
  return[x,y]
}

export function writers({lines,tiles}:Who):Writers{
  const written=lines.map(({dir,...l}):Written=>({...l,dir:dir??'ltr',language:languages[l.lang]??l.lang}))
  const boxes=Object.fromEntries(Object.entries(tiles).map(([name,t])=>[name,t.boxes.map(([line,...n])=>{
    const [x,y,w,h,rot,middle,half]=n.map(v=>v/1e4)
    return{id:lines[line].id,line,x,y,w,h,rot,middle,half,c:cos(rot),s:sin(rot)}
  })])) as Record<Tile,(Box&{id:string,line:number,middle:number,half:number,c:number,s:number})[]>
  // The placed line closest to a point of the straight page, and how far it is:
  // below zero inside the band its letters fill. The scans repeat, the moon doesn't.
  const nearest=(tile:Tile,a:number,b:number,id?:string)=>{
    let far=Infinity,found,x=0,y=0
    for(const o of boxes[tile]??[]){
      if(id&&o.id!==id)continue
      let dx=a-o.x,dy=b-o.y
      if(tile!=='moon'){dx-=round(dx);dy-=round(dy)}
      const across=abs(dx*o.c+dy*o.s)-o.w/2,down=abs(dy*o.c-dx*o.s-o.middle)-o.half
      const d=across>0&&down>0?hypot(across,down):max(across,down)
      if(d<far){far=d;found=o;x=a-dx;y=b-dy}
    }
    return found&&{o:found,far,x,y}
  }
  return{
    at(tile,u,v){
      if(tile==='moon'&&hypot(u-.5,v-.5)>rim)return
      const hit=nearest(tile,...straight(tile,u,v))
      // Half a row of slack covers the gaps between words and rows.
      if(hit&&hit.far<tiles[tile].row/2e4)return written[hit.o.line]
    },
    // The one nearest the point, and on the point's side of the edge when it
    // wraps, so x and y can be a little under 0 or over 1.
    box(tile,id,u,v){
      const hit=nearest(tile,...straight(tile,u,v),id)
      if(!hit)return
      const {o,x,y}=hit
      if(tile!=='water'&&tile!=='moon')return{x,y,w:o.w,h:o.h,rot:o.rot}
      // A bent line gets a box along its own slope that holds all of it.
      const edge=(k:number,side:number)=>{const p=(k/16-.5)*o.w,q=side*o.h/2;return bent(tile,x+p*o.c-q*o.s,y+p*o.s+q*o.c)}
      const from=edge(0,0),to=edge(16,0),rot=Math.atan2(to[1]-from[1],to[0]-from[0]),c=cos(rot),s=sin(rot)
      let l=Infinity,r=-Infinity,t=Infinity,d=-Infinity
      for(let k=0;k<=16;k++)for(const side of [-1,1]){
        const [p,q]=edge(k,side),e=p*c+q*s,f=q*c-p*s
        l=min(l,e);r=max(r,e);t=min(t,f);d=max(d,f)
      }
      const e=(l+r)/2,f=(t+d)/2
      return{x:e*c-f*s,y:e*s+f*c,w:r-l,h:d-t,rot}
    }
  }
}

export async function loadWriters(url=resource('opus/room/who.json')):Promise<Writers>{
  const r=await fetch(url)
  if(!r.ok)throw Error(`${url}: ${r.status}`)
  return writers(await r.json() as Who)
}
