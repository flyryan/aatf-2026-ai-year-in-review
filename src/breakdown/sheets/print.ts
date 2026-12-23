import {resource} from '../../overture/stream.ts'
import {type Paper} from '../../opus/paper.ts'
import {type V2} from '../../opus/kit.ts'
import {type BuildingId,type PaperSize} from '../api.ts'
import {edge} from './net.ts'
import {skins,stand,type Skin} from './skin.ts'
import {block,size,titles} from './words.ts'
import {disc,letters,margin,numbers,papers,type Places} from './page.ts'
import places from './places.json' with {type:'json'}

// The page is one SVG with attributes only, so that it prints the same way
// from the site and from the offline file. Everything is in millimetres on a
// page lying on its side, and one turn at the end stands it up for the printer.
const n=(v:number)=>String(+v.toFixed(3)),line=(points:V2[],close=true)=>'M'+points.map(p=>n(p[0])+' '+n(p[1])).join('L')+(close?'Z':'')
const sans=`font-family="Work, 'Work Sans', Arial, sans-serif"`,serif=`font-family="Newsreader, Georgia, serif"`
const hex=(c:number[])=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(1,v))*255).toString(16).padStart(2,'0')).join('')
const dashes=['','3.2 1.3','3.2 1 .4 1']

// Sheets that touch become one shape: an edge that two of them share goes.
// Where they lie over each other an edge can come twice, so edges are counted.
export function around(shapes:V2[][]):V2[][]{
  const name=(p:V2)=>Math.round(p[0]*2e3)+','+Math.round(p[1]*2e3),edges=new Map<string,[V2,V2][]>()
  for(const s of shapes)s.forEach((a,i)=>{
    const b=s[(i+1)%s.length],key=name(a)+' '+name(b),back=edges.get(name(b)+' '+name(a))
    if(name(a)===name(b))return
    if(back?.length)back.pop();else edges.set(key,[...edges.get(key)??[],[a,b]])
  })
  const from=new Map<string,[V2,V2][]>(),loops:V2[][]=[]
  const all=[...edges.values()].flat()
  for(const e of all){const k=name(e[0]);from.set(k,[...from.get(k)??[],e])}
  for(const e of all){
    const loop:V2[]=[]
    for(let k=name(e[0]);;){const step=from.get(k)?.pop();if(!step)break;loop.push(step[0]);k=name(step[1])}
    if(loop.length>2)loops.push(loop)
  }
  return loops
}

// What is seen from straight above, in areas of one colour and one run of
// writing. map takes a place in the handwriting to a place on the piece.
type Area={paper:string,ink?:string,map?:number[],z:number,shapes:V2[][]}
type Tri=Skin[number]
// Triangles that belong to one sheet, or to one rounded thing like a loaf.
function joined(skin:Skin):{tris:Tri[],round:boolean}[]{
  const tris=skin.filter(([a,b,c])=>a[5]>=.05&&(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])>1e-6)
  // Leaning more than ten degrees, so part of something with a shape.
  const tilted=tris.map(([a,b,c])=>{
    const [x,y,z,u,v,w]=[0,1,2].map(i=>b[i]-a[i]).concat([0,1,2].map(i=>c[i]-a[i])),n=x*v-y*u
    return n<.985*Math.hypot(y*w-z*v,z*u-x*w,n)
  }),group=tris.map((_,i)=>i)
  const top=(i:number):number=>group[i]===i?i:group[i]=top(group[i]),at=new Map<string,{i:number,p:number[]}[]>()
  tris.forEach((t,i)=>t.forEach(p=>{
    const key=[...p.slice(0,3).map(v=>Math.round(v*2e3)),hex(p.slice(6,9)),p[13]>.9].join(),here=at.get(key)??[]
    for(const o of here)if(tilted[i]||tilted[o.i]||Math.hypot(o.p[14]-p[14],o.p[15]-p[15])<.004)group[top(i)]=top(o.i)
    at.set(key,[...here,{i,p}])
  }))
  const out=new Map<number,{tris:Tri[],round:boolean}>()
  tris.forEach((t,i)=>{const g=out.get(top(i))??{tris:[],round:false};g.tris.push(t);g.round||=tilted[i];out.set(top(i),g)})
  return [...out.values()]
}
export function areas(skin:Skin):Area[]{
  const out=new Map<string,Area>()
  for(const {tris,round} of joined(skin)){
    const size=([a,b,c]:Tri)=>((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/2
    const all=tris.flat(),whole=tris.reduce((s,t)=>s+size(t),0),[a,b,c]=[...tris].sort((p,q)=>size(q)-size(p))[0]
    const span=(k:number)=>Math.max(...all.map(p=>p[k]))-Math.min(...all.map(p=>p[k])),long=Math.hypot(span(0),span(1))
    const x1=b[0]-a[0],y1=b[1]-a[1],x2=c[0]-a[0],y2=c[1]-a[1],u1=b[14]-a[14],v1=b[15]-a[15],u2=c[14]-a[14],v2=c[15]-a[15],d=u1*v2-u2*v1
    const paper=hex(a.slice(6,9)),lit=a[13]>.9
    // Nobody can read a line on a window bar, or on something round.
    let map:number[]|undefined
    if(!round&&a[13]<.2&&hex(a.slice(10,13))!==paper&&whole/long>.09&&Math.abs(d)>1e-7){
      const A=(x1*v2-x2*v1)/d,C=(x2*u1-x1*u2)/d,B=(y1*v2-y2*v1)/d,D=(y2*u1-y1*u2)/d
      map=[A,B,C,D,a[0]-A*a[14]-C*a[15],a[1]-B*a[14]-D*a[15]]
    }
    // A pane fills its hole exactly. It goes on after the wall, for its outline.
    const high=tris.reduce((s,t)=>s+size(t)*(t[0][2]+t[1][2]+t[2][2])/3,0)/whole,z=Math.max(high,lit?.001:a[13]>.4?.0015:-1)
    const key=[paper,map?.map(v=>Math.round(v*100)),z.toFixed(3)].join(),area=out.get(key),shapes=tris.map(t=>t.map((p):V2=>[p[0],p[1]]))
    if(area)area.shapes.push(...shapes)
    else out.set(key,{paper,z,map,shapes,ink:map&&hex([0,1,2].map(i=>a[6+i]+(a[10+i]-a[6+i])*.92))})
  }
  return [...out.values()].sort((a,b)=>a.z-b.z)
}

const none=()=>({uniforms:{}}) as unknown as Paper
export const parts=(id:BuildingId)=>skins(id,stand({home:none,roof:none,tree:none,moon:none,plain:none},id))

const tile=3.4
export async function printable(id:BuildingId,paper:PaperSize,url:(file:string)=>string=resource):Promise<string>{
  const {net,film,more,up}=parts(id),at=(places as unknown as Places)[id][paper],[W,H]=papers[paper],{scale}=at
  const defs:string[]=[],art:string[]=[],lines:string[]=[],words:string[]=[]
  let count=0
  const placed=(piece:string)=>{
    const [x,y,turn]=at.pieces[piece],c=[1,0,-1,0][turn],s=[0,1,0,-1][turn]
    // Piece units with y up, to millimetres with y down.
    const m=[c*scale,s*scale,s*scale,-c*scale,margin+x,margin+y]
    return {m,to:([u,v]:V2):V2=>[m[0]*u+m[2]*v+m[4],m[1]*u+m[3]*v+m[5]]}
  }
  const written=(a:Area,d:string,m:number[],scan:string)=>{
    const [A,B,C,D,E,F]=a.map!,name='sheet-m'+ ++count
    const all=a.shapes.flat(),det=A*D-B*C,box=[1e9,1e9,-1e9,-1e9]
    for(const [x,y] of all){
      const u=(D*(x-E)-C*(y-F))/det,v=(A*(y-F)-B*(x-E))/det
      box[0]=Math.min(box[0],u);box[1]=Math.min(box[1],v);box[2]=Math.max(box[2],u);box[3]=Math.max(box[3],v)
    }
    const g=[m[0]*A+m[2]*B,m[1]*A+m[3]*B,m[0]*C+m[2]*D,m[1]*C+m[3]*D,m[0]*E+m[2]*F+m[4],m[1]*E+m[3]*F+m[5]],tiles:string[]=[]
    for(let i=Math.floor(box[0]/tile-.001);i*tile<box[2]+.001;i++)for(let j=Math.floor(box[1]/tile-.001);j*tile<box[3]+.001;j++)
      tiles.push(`<use href="#sheet-${scan}" transform="matrix(1 0 0 -1 ${n(i*tile)} ${n((j+1)*tile)})"/>`)
    defs.push(`<mask id="${name}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g transform="matrix(${g.map(v=>+v.toFixed(5)).join(' ')})">${tiles.join('')}</g></mask>`)
    // Ink first. Then the paper, wherever the scan is white.
    return `<path d="${d}" fill="${a.ink}"/><path d="${d}" fill="${a.paper}" stroke="${a.paper}" stroke-width=".08" mask="url(#${name})"/>`
  }
  for(const p of net.pieces){
    const {m,to}=placed(p.id)
    for(const f of p.faces){
      const outline=line(f.outline.map(to))
      if(f.tab&&f.id!=='neck'){art.push(`<path d="${outline}" fill="#ececec"/>`);continue}
      const key=p.id+'/'+f.id,list=areas([...key==='house/back'?up:film.get(key)??[],...more.get(key)??[]])
      const scan=/roof|eave|spire/.test(key)?'roof':'home',clip='sheet-c'+ ++count,body=list.find(a=>a.map)??list[0]
      defs.push(`<clipPath id="${clip}"><path d="${outline}"/></clipPath>`)
      const paint=[`<path d="${outline}" fill="${body.paper}"/>`]
      const d=(a:Area)=>around(a.shapes).map(s=>line(s.map(to))).join('')
      for(let i=0;i<list.length;){
        const a=list[i]
        if(a.map){paint.push(written(a,d(a),m,scan));i++;continue}
        // Paper that only carries on where the writing stops needs no outline.
        if(a.paper===body.paper&&Math.abs(a.z)<8e-4){paint.push(`<path d="${d(a)}" fill="${a.paper}" stroke="${a.paper}" stroke-width=".08"/>`);i++;continue}
        // Plain sheets of one colour get one outline round all of them.
        const run:string[]=[]
        for(;i<list.length&&!list[i].map&&list[i].paper===a.paper;i++)run.push(d(list[i]))
        paint.push(`<path d="${run.join('')}" fill="${a.paper}" stroke="#4a2a1a" stroke-width=".5" stroke-linejoin="round"/><path d="${run.join('')}" fill="${a.paper}" stroke="${a.paper}" stroke-width=".04"/>`)
      }
      art.push(`<g clip-path="url(#${clip})">${paint.join('')}</g>`)
    }
    for(const f of p.faces)if(f.on&&Math.abs(f.turn)>.01){
      const d=line(edge(f).map(to),false),kind=f.turn>0?1:2
      lines.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width=".9" stroke-opacity=".8"/><path data-line="${kind===1?'mountain':'valley'}" d="${d}" fill="none" stroke="#000" stroke-width=".3" stroke-dasharray="${dashes[kind]}"/>`)
    }
    lines.push(`<path data-line="cut" data-piece="${p.id}" d="${around(p.faces.map(f=>f.outline)).map(s=>line(s.map(to))).join('')}" fill="none" stroke="#000" stroke-width=".4" stroke-linejoin="round"/>`)
  }
  for(const k of net.marks)if(k.at.length){
    const d=line(k.at.map(placed(k.piece).to),k.at.length>2)
    lines.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width=".7" stroke-opacity=".8"/><path data-line="mark" d="${d}" fill="none" stroke="#000" stroke-width=".22" stroke-dasharray=".5 .7"/>`)
  }
  // Numbers are upright on the page, whichever way a piece is turned.
  const middle=(x:number,y:number,big:number,text:string,more='')=>`<text x="${n(x)}" y="${n(y+big*.35)}" ${sans} font-size="${n(big)}" font-weight="600" text-anchor="middle" fill="#000"${more}>${text}</text>`
  for(const l of numbers(net,scale,p=>at.pieces[p][2]))words.push(middle(...placed(l.piece).to(l.at),l.big,String(l.n),l.tab?` data-tab="${l.n}"`:` stroke="#fff" stroke-width=".7" paint-order="stroke" data-glue="${l.n}"`))
  // A white letter on a black disc is never taken for a number to glue.
  const badge=(x:number,y:number,r:number,letter:string,more='')=>`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="#000"${more}/><text x="${n(x)}" y="${n(y+r*.52)}" ${sans} font-size="${n(r*1.45)}" font-weight="700" text-anchor="middle" fill="#fff">${letter}</text>`
  const names=letters(net)
  for(const {id:p,letter} of names)words.push(badge(margin+at.tags[p][0],margin+at.tags[p][1],disc,letter,` data-tag="${p}"`))
  const [x,y,wide]=at.words
  for(const r of block(id,wide,names).rows){
    const X=margin+x+r.x,Y=margin+y+r.y
    if(r.kind==='key'){
      words.push(`<path d="M${n(X)} ${n(Y-1.1)}h9" fill="none" stroke="#000" stroke-width="${r.line?.3:.4}"${r.line?` stroke-dasharray="${dashes[r.line]}"`:''}/>`)
    }
    if(r.letter)words.push(badge(X+1.8,Y-1.15,1.8,r.letter))
    const big=r.kind==='title'?size.title:r.kind==='credit'?size.credit:size.body
    words.push(`<text x="${n(X+(r.kind==='key'?11:r.kind==='part'?4.6:0))}" y="${n(Y)}" ${r.kind==='title'?serif:sans} font-size="${big}"${r.kind==='number'?' font-weight="700"':r.kind==='title'?' font-weight="500"':''} fill="#000">${r.text}</text>`)
  }
  const real=paper==='a4'?['210mm','297mm']:['8.5in','11in']
  for(const s of ['home','roof'])defs.unshift(`<image id="sheet-${s}" width="${tile+.003}" height="${tile+.003}" preserveAspectRatio="none" href="${url(`opus/writing-${s}.webp`)}"/>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${real[0]}" height="${real[1]}" viewBox="0 0 ${H} ${W}" role="img" aria-label="${titles[id]}: a sheet to print, cut out and fold"><defs>${defs.join('')}</defs>`+
    `<rect width="${H}" height="${W}" fill="#fff"/><g transform="matrix(0 1 -1 0 ${H} 0)">${art.join('')}${lines.join('')}${words.join('')}</g></svg>`
}
