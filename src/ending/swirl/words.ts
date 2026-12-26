import {Group,Matrix4,Mesh,PlaneGeometry,ShaderMaterial,Vector2,Vector3,type Object3D} from 'three'
import type {Frame,Kit,Step,View} from '../station.ts'
import {clock,label,lettering} from '../world/label.ts'
import {type Note,note,writing} from '../world/note.ts'

// Everything there is to read is placed in the picture as it is seen at one
// moment, so that it is composed for every shape of screen, and then stands
// still in the world while the camera goes on.
// A spot: -1 to 1 across and up the picture, and the size of a row as a share
// of the picture's height (wide, at 16:9) or width (upright).
export type Spot=readonly [x:number,y:number,size:number]
export const isTall=(f:Pick<Frame,'w'|'h'>)=>f.w<f.h*.85
const eye=new Vector3(),to=new Vector3(),up=new Vector3(),m=new Matrix4()
export function pin(o:Object3D,v:View,f:Pick<Frame,'w'|'h'>,[x,y,size]:Spot,base:number,far:number){
  eye.set(...v.position);to.set(...v.target)
  const half=Math.tan(v.fov*Math.PI/360)*far,wide=Math.min(half*f.w/f.h,half*1.95)
  // As the hall turns its camera, so that a line of type stays level.
  up.set(Math.sin(v.roll??0),Math.cos(v.roll??0),0)
  m.lookAt(eye,to,up);o.quaternion.setFromRotationMatrix(m)
  o.position.set(x*wide,y*half,-far).applyQuaternion(o.quaternion).add(eye)
  // An upright tablet is wider than a phone: the rows keep their distance. One
  // that lies is narrower than the film: a line that fits there fits here.
  o.scale.setScalar(size*2*(isTall(f)?Math.min(wide,half*.5):Math.min(half,wide*9/16))/base)
}
const sat=(x:number)=>Math.max(0,Math.min(1,x))
export interface Said{
  wide:string|readonly string[],tall:string|readonly string[]
  at:Spot,atTall:Spot
  from:number,until:number
  // Placed as seen at this second. Without it, it goes with the camera.
  seen?:number,seenTall?:number
  bright?:number
  // How it comes and goes, in seconds
  soft?:number
}
export interface Wrote{
  text:string,rows:readonly string[],rowsTall:readonly string[]
  at:Spot,atTall:Spot
  from:number,done:number,gone:number,over:number
  // Without it, it goes with the camera, like the type.
  seen?:number,seenTall?:number
}
export interface Counts{at:Spot,atTall:Spot,align?:'left'|'right',color?:readonly [number,number,number],seen?:number,seenTall?:number,
  // What it counts, one and many, smaller and on the same line
  unit?:readonly [string,string],text(t:number):string,show(t:number):number}
// A soft dark place in the picture, behind words that would stand on lights:
// its middle and how far it reaches, both as in a Spot.
export interface Shade{at:readonly [number,number],half:readonly [number,number],atTall:readonly [number,number],halfTall:readonly [number,number],deep:number,show(t:number):number}
function shadow(){
  const u={at:{value:new Vector2()},half1:{value:new Vector2()},deep:{value:0}}
  const mesh=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'uniform vec2 at,half1;varying vec2 p;void main(){p=position.xy;gl_Position=vec4(at+p*half1,0.,1.);}',
    fragmentShader:'uniform float deep;varying vec2 p;void main(){float r=length(p);gl_FragColor=vec4(0.,0.,0.,deep*(1.-smoothstep(.30,1.,r)));}'}))
  // After the lights of the city, before all type
  mesh.frustumCulled=false;mesh.renderOrder=13;mesh.layers.set(1)
  return {mesh,u}
}
const share=.46
export function words(kit:Kit,group:Group,view:(f:Frame)=>View,far:number,said:readonly Said[],wrote:Wrote|readonly Wrote[],counts:readonly Counts[],shades:readonly Shade[]=[]){
  const root=new Group(),notes:readonly Wrote[]=Array.isArray(wrote)?wrote:[wrote as Wrote];group.add(root)
  let tall:boolean|undefined,shape=0,labels:ReturnType<typeof label>[]=[],clocks:ReturnType<typeof clock>[]=[],units:(ReturnType<typeof label>[]|undefined)[]=[],hands:Note[]=[]
  const dark=shades.map(()=>shadow())
  for(const d of dark)group.add(d.mesh)
  const clear=()=>{for(const x of [...labels,...clocks,...units.flatMap(x=>x??[]),...hands])x.dispose();labels=[];clocks=[];units=[];hands=[];root.clear()}
  // Type belongs after the lens, also when it is made anew for a turned tablet.
  const front=(o:Object3D)=>{o.traverse(x=>x.layers.set(x.userData.over?3:1));root.add(o)}
  const ahead=(o:Object3D)=>o.traverse(x=>{const u=((x as Mesh).material as ShaderMaterial|undefined)?.uniforms;if(u?.map)kit.renderer.initTexture(u.map.value)})
  const all={
    root,
    // One piece of type for each step. The note is there last. Whoever turns a
    // tablet needs all of it now: `writing` and `lettering` wait for the browser,
    // `note` and `label` do not. Type that is only drawn goes to the card at the
    // first picture, all of it at once. So each piece is sent here.
    *making(f:Pick<Frame,'w'|'h'>,now=false):Generator<Step>{
      const high=isTall(f)
      if(high===tall)return
      clear();tall=undefined;shape=0
      for(const s of said){const o={text:high?s.tall:s.wide,size:.2},x=now?label(kit,o):yield* lettering(kit,o);labels.push(x);front(x.root);yield 'work'}
      for(const c of counts){const x=clock(kit,{size:.2,align:c.align,color:c.color});clocks.push(x);front(x.root);if(!now)ahead(x.root);yield 'work'
        const pair:ReturnType<typeof label>[]=[];units.push(c.unit&&pair)
        for(const text of c.unit??[]){const o={text,size:.2*share,color:c.color},x=now?label(kit,o):yield* lettering(kit,o);pair.push(x);front(x.root);yield 'work'}}
      for(const s of notes){const o={text:s.text,width:40,size:.3,rows:high?s.rowsTall:s.rows},x=now?note(kit,o):yield* writing(kit,o);hands.push(x);front(x.root);yield 'work'}
      tall=high;yield 'work'
    },
    build(f:Pick<Frame,'w'|'h'>){for(const _ of all.making(f,true));},
    get note(){return hands[0]},
    // Where the first note's last letter ends, and where its first one begins
    end(u=1){const [hand]=hands;hand.root.updateMatrix();return hand.tip(u).at.applyMatrix4(hand.root.matrix)},
    place(f:Frame){
      all.build(f)
      // Fewer pixels of the same shape change nothing.
      const now=f.w/f.h,fresh=Math.abs(now-shape)>.004;if(fresh)shape=now
      const as=(t:number)=>view({...f,t}),deep=(v:View,fixed:boolean)=>fixed?far:Math.min(far,(v.focus??far)*.88)
      said.forEach((s,i)=>{const seen=tall?s.seenTall??s.seen:s.seen;if(seen===undefined?f.t>s.from-.5&&f.t<s.until+.5:fresh){const v=as(seen??f.t);pin(labels[i].root,v,f,tall?s.atTall:s.at,.2,deep(v,seen!==undefined))}})
      counts.forEach((c,i)=>{const seen=tall?c.seenTall??c.seen:c.seen;if(seen===undefined?c.show(f.t)>0:fresh){const v=as(seen??f.t);pin(clocks[i].root,v,f,tall?c.atTall:c.at,.2,deep(v,seen!==undefined))}})
      notes.forEach((s,i)=>{const seen=tall?s.seenTall??s.seen:s.seen;if(seen===undefined?f.t>s.from-.1&&f.t<s.over+.1:fresh){const v=as(seen??f.t);pin(hands[i].root,v,f,tall?s.atTall:s.at,.3,deep(v,seen!==undefined))}})
      return fresh
    },
    update(f:Frame){
      const {t}=f,fresh=all.place(f)
      said.forEach((s,i)=>{const k=s.soft??.35;labels[i].set(f.low?+(t>=s.from):sat((t-s.from)/(k*1.6)),(s.bright??1)*sat((s.until-t)/k))})
      counts.forEach((c,i)=>{
        const text=c.text(t),show=c.show(t),root=clocks[i].root;clocks[i].set(text,show)
        units[i]?.forEach((x,k)=>{
          const on=(text==='1')===(k===0);x.set(1,on?show:0)
          if(!on||!show)return
          // All letters of this type are equally wide: so far the number reaches.
          const one=x.width/c.unit![k].length/share
          x.root.quaternion.copy(root.quaternion);x.root.scale.copy(root.scale)
          x.root.position.set((text.length+.30)*one*root.scale.x,0,0).applyQuaternion(root.quaternion).add(root.position)
        })
      })
      shades.forEach((s,i)=>{
        const {mesh,u}=dark[i],k=s.show(t);mesh.visible=k>.001;u.deep.value=s.deep*k
        u.at.value.set(...tall?s.atTall:s.at);u.half1.value.set(...tall?s.halfTall:s.half)
      })
      // A little beyond the end, so that the last full stop is there as well.
      notes.forEach((s,i)=>hands[i].set(f.low?1.02*+(t>=s.from):t>=s.done?1.02:sat((t-s.from)/(s.done-s.from)),f.low?+(t>s.over):sat((t-s.gone)/(s.over-s.gone))))
      return fresh
    },
    dispose(){clear();root.removeFromParent();for(const {mesh} of dark){mesh.geometry.dispose();mesh.material.dispose();mesh.removeFromParent()}}
  }
  return all
}
