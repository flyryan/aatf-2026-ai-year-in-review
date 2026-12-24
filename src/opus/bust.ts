import {type C} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {mix} from '../stage/math.ts'
import type {Art} from './art.ts'

// Skunky at the edge of the desk with his head loose, for the tree in line 6.
// follow.ts says how he holds it.
export type Head={who:'low'|'level'|'awe',turn:number,look:[number,number],lids:number,drag:number}
// The low head is the level one, turned this far down about the far end of his
// jaw.
export const down=14.8
const hinge=[820,695]

// Where the pieces are in their sheets and where they go in the drawing, from
// tools/opus/heads.py: x, y, width, height, x, y.
type Piece=readonly number[]
const body:Piece=[0,0,1337,1090,163,410]
const heads:Record<Head['who'],{head:Piece,white?:Piece,lids?:Piece,eyes?:number[][],iris?:[number,number][],size?:number,crest:number}>={
  low:{head:[0,765,750,742,230,149],white:[885,1513,383,174,330,490],lids:[756,765,481,326,285,364],eyes:[[377,587,41,70],[640,580,69,80]],iris:[[383,587],[618,584]],size:.88,crest:510},
  level:{head:[0,0,797,759,238,91],white:[489,1513,390,196,370,393],lids:[0,1513,483,326,325,287],eyes:[[421,474,43,71],[684,507,71,77]],iris:[[429,474],[669,507]],size:1,crest:470},
  awe:{head:[803,0,797,759,238,91],crest:470}
}
const irises:Piece[]=[[1374,1513,72,98],[1274,1513,94,113]]
const put=(c:C,image:CanvasImageSource,[sx,sy,w,h,x,y]:Piece)=>c.drawImage(image,sx,sy,w,h,x,y,w,h)

// Skunky on the desk in the pixels of his drawings, with his head on a hinge.
export function bust(c:C,a:Art,h:Head){
  const image=source(a['tree-heads']),k=heads[h.who]
  put(c,source(a['tree-body']),body)
  c.save();c.translate(hinge[0],hinge[1]);c.rotate((h.turn+(h.who==='low'?down:0))*Math.PI/180);c.translate(-hinge[0],-hinge[1])
  if(k.white&&k.iris){
    // The eyes are open in the head, and the irises move behind it.
    put(c,image,k.white)
    k.iris.forEach(([x,y],i)=>{
      const [sx,sy,w,q]=irises[i],s=k.size!,X=x+h.look[0]*14*s,Y=y-h.look[1]*(h.look[1]<0?38:32)*s
      c.drawImage(image,sx,sy,w,q,X-w*s/2,Y-q*s/2,w*s,q*s)
    })
  }
  // His crest and ears lag behind, more the higher they are.
  const [sx,sy,w,q,x,y]=k.head,rigid=k.crest-y,sway=Math.max(-26,Math.min(26,-10*h.drag)),rows=Math.abs(sway)<.3?0:27
  for(let i=0;i<rows;i++){
    const u=rigid*i/rows,n=rigid/rows+1.5
    c.drawImage(image,sx,sy+u,w,n,x+sway*(1-(i+.5)/rows)**2,y+u,w,n)
  }
  const cut=rows?rigid:0
  c.drawImage(image,sx,sy+cut,w,q-cut,x,y+cut,w,q-cut)
  if(h.lids>.8&&k.lids)put(c,image,k.lids)
  else if(h.lids&&k.lids&&k.eyes)for(const [x,y,w,q] of k.eyes){
    // On its way, each lid is a piece of the closed one with a lash line of its own.
    const at=mix(-.45,.72,h.lids),half=w*Math.sqrt(1-at*at)+3,line=y+at*q,edge=()=>{c.moveTo(x-half,line);c.quadraticCurveTo(x-half*.05,line-q*(.85-1.05*h.lids),x+half,line-4)}
    c.save();c.beginPath();edge();c.lineTo(x+w+50,line-6);c.lineTo(x+w+50,y-q);c.lineTo(x+w*.6,y-q-14);c.lineTo(x-w-14,y-q-14);c.lineTo(x-w-14,line);c.closePath();c.clip();put(c,image,k.lids);c.restore()
    c.beginPath();edge();c.strokeStyle='#17110f';c.lineWidth=9;c.lineCap='round';c.stroke()
  }
  c.restore()
}
