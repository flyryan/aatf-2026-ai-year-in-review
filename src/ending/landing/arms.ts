import paintings from '../../../art/ending/landing/layout.json' with {type:'json'}
import type {C,Point} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import type {Step} from '../../overture/shaders.ts'
import type {Glass,Texture} from '../../glass/glass.ts'
import {type Good,blankOn} from './supply.ts'
import {cues} from './times.ts'
import {under} from './shade.ts'
import {sweep} from './leaf.ts'
import {Skin} from './puppet.ts'
import {type Left,type Held,type Right,type Shown,type Side,Paw,holds,left,right as bent,scale} from './paws.ts'

// His two arms from straight above, painted. Each lies level in its drawing, the paw to
// the left. His fingers bend (paws.ts), and one point of each drawing holds the whole arm.
// The pencil has a picture of its own, for it stays there without him. Units are those of
// the page.
type Cel={size:readonly number[],tip:readonly number[],along:number,scale:number}
export const cels=paintings.arms as Record<keyof typeof paintings.arms,Cel>
export type Arm=keyof typeof cels
const sheets={left:'paw-left',right:'paw-right'} as const
export const armFiles=Object.fromEntries([...Object.keys(cels),...Object.values(sheets)].map(name=>[name,'ending/landing/'+name+'.webp'])) as Record<Arm|typeof sheets[Side],string>
// Upright the pad is smaller, but nearer: he is a little smaller on it.
export const sized=(phone:boolean)=>phone?.936:1

// He sits square in front of the pad, so both arms come from below. The left forearm
// turns round one place at his side.
export const leftRuns=([x,y]:Point,phone:boolean)=>{const [X,Y]=phone?[-5,1010]:[20,980];return Math.atan2(Y-y,X-x)}
// The right one: steep when he has the edge, nearly level when he reaches over the fold.
// When, and where to it runs in degrees, wide and upright: 90 is straight down. He sits
// there with shoulder and elbow in art/ending/stage-4.
const runs=[[[9.8,92],[10.3,91],[10.8,76],[11.2,46],[11.55,40],[12.05,47],[12.4,53],[12.95,76],[18.4,76],[18.9,80]],
  [[9.8,102],[10.3,104],[10.8,92],[11.2,60],[11.55,48],[12.05,50],[12.4,57],[12.95,85],[18.4,85],[18.9,88]]] as const
export const rightRuns=(t:number,phone:boolean)=>sweep(runs[phone?1:0],t)*Math.PI/180

// `z`: how high above the page it is, in units of the page. `near`: how much larger it
// looks for that.
export function arm(c:C,art:Record<string,HTMLImageElement>,name:Arm,[x,y]:Point,turn:number,phone:boolean,z:number,near=1+z/1200){
  const {size:[w,h],tip:[X,Y],along,scale}=cels[name],k=sized(phone)*near/scale,im=art[name]
  c.save();c.translate(x,y);c.rotate(turn-along*Math.PI/180);c.scale(k,k);c.translate(-X,-Y)
  under(c,cels[name],im,z,k);c.drawImage(source(im),0,0,w,h)
  c.restore()
}

// Both paws on the card. First somebody says how they are at this moment, then they are
// drawn, and what they throw on the page can be drawn from the same meshes.
export type Lies={at:Point,turn:number,z:number,near:number} // where the arm is held, as on the page
const uses:Record<Side,readonly [number,number]>={left:[cues.paws.left[0]-.04,cues.paws.left[1]+.04],right:[cues.paws.right[0]-.04,cues.paws.right[1]+.04]}
export class Paws{
  readonly programs=['skin'] as const
  private there:Partial<Record<Side,{paw:Paw,skin:Skin}>>={}
  private now:Record<Side,{shown:Shown[],box:number[]}>={left:{shown:[],box:[]},right:{shown:[],box:[]}}
  private glass:Glass
  constructor(glass:Glass){this.glass=glass}
  compile(){Skin.compile(this.glass)}
  goods(pictures:Record<string,HTMLImageElement>):Good[]{
    const {glass,there}=this
    return (['left','right'] as const).map(side=>{
      let sent:Texture[]=[],skin:Skin|undefined
      return {uses:[uses[side]],lead:2.8,
        *bring():Generator<Step>{
          const paw=new Paw(side);yield* paw.make()
          const sheet=yield* glass.send(pictures[sheets[side]]);sent.push(sheet)
          const pencil=side==='left'?yield* glass.send(pictures['arm-pencil']):sheet;if(pencil!==sheet)sent.push(pencil)
          skin=new Skin(glass)
          for(const {key,uv,faces,own,like} of paw.parts.values()){skin.add(key,{uv,faces,texture:own?pencil:sheet,over:like&&{uv:like,texture:sheet}});yield 'work'}
          there[side]={paw,skin}
        },
        drop(){delete there[side];skin?.drop();skin=undefined;for(const {texture} of sent)glass.gl.deleteTexture(texture);sent=[]}
      }
    })
  }
  // Drawn once while nobody looks, so that the card has it ready.
  proof(){const s=new Skin(this.glass);s.add('x',{uv:new Float32Array(6),faces:[0,1,2],texture:blankOn(this.glass)});s.draw(['x'],[1,0,0,0,1,0,0,0,1],1,1);s.drop()}
  // The left one, with the pencil unless that lies there already.
  left(now:Left,pencil:Held&{z:(along:number)=>number}|undefined,lies:Lies,phone:boolean){
    const has=this.there.left;if(has)this.put('left',left(has.paw,now,pencil),lies,phone)
  }
  // The right one. Its thumb is the last part: it can have the leaf below it.
  right(way:Right,lies:Lies,phone:boolean){
    const has=this.there.right;if(!has)return
    const {under,thumb}=bent(has.paw,way);this.put('right',[...under,thumb],lies,phone)
  }
  private put(side:Side,shown:Shown[],{at:[x,y],turn,z,near}:Lies,phone:boolean){
    const {paw,skin}=this.there[side]!,k=sized(phone)*near/scale,c=Math.cos(turn)*k,s=Math.sin(turn)*k,[X,Y]=holds(side),to=[c,s,-s,c,x-c*X+s*Y,y-s*X-c*Y],box=[1e9,1e9,-1e9,-1e9]
    for(const part of shown){
      const key=typeof part==='string'?part:part[0],{at}=paw.parts.get(key)!
      skin.put(key,at,to,z)
      for(let i=0;i<at.length;i+=3){const X=to[0]*at[i]+to[2]*at[i+1]+to[4],Y=to[1]*at[i]+to[3]*at[i+1]+to[5];box[0]=Math.min(box[0],X);box[1]=Math.min(box[1],Y);box[2]=Math.max(box[2],X);box[3]=Math.max(box[3],Y)}
    }
    this.now[side]={shown,box}
  }
  // What of it is seen, from below to the top: x, y on the page, the height above it, and
  // its place on its picture (puppet.ts says how they lie on the card).
  meshes(side:Side,part:'all'|'under'|'thumb'='all'){const has=this.there[side];return has?this.some(side,part).map(p=>has.skin.mesh(typeof p==='string'?p:p[0])):[]}
  // Where that is on the page: left, top, right and bottom.
  box(side:Side){return this.now[side].box}
  private some(side:Side,part:'all'|'under'|'thumb'){const {shown}=this.now[side];return part==='all'?shown:part==='thumb'?shown.slice(-1):shown.slice(0,-1)}
  // Only the piece of the frame where it is goes through the card, and as fine as it fits.
  // `paper`: where the page lies in the frame.
  draw(c:C,w:number,h:number,paper:DOMMatrix,side:Side,part:'all'|'under'|'thumb'='all'){
    const has=this.there[side],{box}=this.now[side],shown=this.some(side,part)
    if(!has||!shown.length)return
    const {glass}=this,{gl}=glass,k=Math.min(1,2000/Math.max(w,h)),X=Math.round(w*k),Y=Math.round(h*k)
    const corners=[[0,1],[2,1],[0,3],[2,3]].map(([i,j])=>paper.transformPoint({x:box[i],y:box[j]})),xs=corners.map(p=>p.x),ys=corners.map(p=>p.y)
    const l=Math.max(0,Math.floor(Math.min(...xs))-1),t=Math.max(0,Math.floor(Math.min(...ys))-1),W=Math.min(w,Math.ceil(Math.max(...xs))+1)-l,H=Math.min(h,Math.ceil(Math.max(...ys))+1)-t
    if(W<=0||H<=0)return
    const f=Math.min(1,X/W,Y/H),a=Math.ceil(W*f),b=Math.ceil(H*f)
    glass.size(X,Y);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,Y-b,a,b);glass.clear()
    has.skin.draw(shown,[paper.a*f,paper.b*f,0,paper.c*f,paper.d*f,0,(paper.e-l)*f,(paper.f-t)*f,1],X,Y)
    gl.disable(gl.SCISSOR_TEST)
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(glass.canvas,0,0,a,b,l,t,a/f,b/f);c.restore()
  }
}
