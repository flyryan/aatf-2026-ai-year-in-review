import {AdditiveBlending,BufferAttribute,BufferGeometry,CylinderGeometry,DoubleSide,Group,Mesh,ShaderMaterial,Vector3} from 'three'
import type {Kit,Step} from '../station.ts'
import {brass,pane} from '../world/pane.ts'
import {cues,ease,held,mix,pushed,sat,second} from './cues.ts'
import {painting,shown,type Shown} from './shown.ts'

// A folding screen of glass: four leaves, one gesture. Wide they stand side by side, upright they hang one under the other.
export const names=['study','figure','painting','film'] as const
export const from=[cues.study-1.2,cues.figure,cues.painting,cues.film]
export const sizes=(phone:boolean)=>phone?{w:1.98,h:1.98*400/550,fold:.16}:{w:1.95,h:1.95*540/470,fold:.26}
// Upright the four hang where page and firework later stand one above the other.
export const aside=(phone:boolean)=>phone?4.9:0
// Where his fingertip is on each picture, by second of the closing, measured on the pictures themselves.
type Tips=readonly (readonly [s:number,u:number,v:number])[]
const study:Tips=[[21.40,.44,.78],[21.47,.436,.785],[21.58,.30,.637],[21.72,.266,.62],[21.88,.26,.624],[22.12,.254,.62],[22.30,.348,.70],[22.55,.47,.848]],
  figure:Tips=[[21.40,.385,.818],[21.64,.357,.723],[21.80,.284,.652],[21.96,.268,.645],[22.12,.27,.635],[22.22,.29,.635],[22.38,.364,.718],[22.70,.548,.825]],
  film:Tips=[[21.40,.424,.723],[21.64,.317,.62],[21.80,.273,.604],[21.96,.263,.62],[22.03,.277,.675],[22.09,.28,.647],[22.22,.32,.628],[22.38,.36,.675],[22.70,.47,.86]],
  push:Tips=[[0,.471,.62],[6,.36,.505],[12,.255,.424],[14,.23,.43],[17,.178,.424],[20,.134,.42],[23,.131,.41]]
const read=(k:Tips,s:number,step=false)=>{
  let i=1;while(i<k.length-1&&s>=k[i][0]-1e-6)i++
  if(step){const a=s>=k[k.length-1][0]-1e-6?k[k.length-1]:k[i-1];return [a[1],a[2]] as const}
  const a=k[i-1],b=k[i],q=sat((s-a[0])/(b[0]-a[0]));return [mix(a[1],b[1],q),mix(a[2],b[2],q)] as const
}
function tip(i:number,t:number,phone:boolean){
  const s=second(t),leaf=([u,v]:readonly [number,number])=>phone?[u,v*540/400] as const:[(u*550-40)/470,v] as const
  if(i===0)return leaf(read(study,held(t),true))
  if(i===1)return leaf(read(figure,s))
  if(i===3)return leaf(read(film,s))
  const p=painting(t,phone),k=ease(cues.widen[0]+.1,cues.widen[0]+.5,t),[a,b]=read(push,pushed(t)),A=phone?(a*626+36)/990:a,[c,d]=leaf(read(film,s))
  return [mix(p.at[0]+(A-p.near[0])*p.z/p.k,p.at[0]+(c-p.far[0])*p.z,k),mix(p.at[1]+(b-p.near[1])*p.z/p.k,p.at[1]+(d-p.far[1])*p.z,k)] as const
}
export interface Screen{readonly root:Group,readonly shown:Shown,update(t:number):void,lamp(i:number):Vector3,at(i:number,x:number,y:number,z?:number):Vector3,turn(i:number):number,dispose():void}
export function* leaves(kit:Kit,phone:boolean):Generator<Step,Screen>{
  const {w,h,fold}=sizes(phone),root=new Group(),pictures=yield* shown(kit,phone)
  const list=names.map((_,i)=>{const p=pane(kit,{picture:pictures.maps[i],raw:true,clear:true,w,h,stand:'none',inset:.03,depth:.035}),holder=new Group();holder.add(p.root);root.add(holder);return {pane:p,holder}})
  yield 'work'
  const metal=brass(kit),top=phone?.42+4*h*Math.cos(fold):0
  const posts=Array.from({length:5},()=>{const o=new Mesh(phone?new CylinderGeometry(.014,.014,w+.16,16).rotateZ(Math.PI/2):new CylinderGeometry(.016,.016,h+.56,16).translate(0,(h+.56)/2,0),metal);root.add(o);return o})
  // One thread from fingertip to fingertip.
  const N=96,at=new BufferAttribute(new Float32Array(N*6),3),to=new BufferAttribute(new Float32Array(N*6),3),side=new Float32Array(N*4),order:number[]=[],g=new BufferGeometry()
  for(let i=0;i<N;i++){side.set([i/(N-1),-1,i/(N-1),1],i*4);if(i)order.push(i*2-2,i*2,i*2+1,i*2-2,i*2+1,i*2-1)}
  g.setAttribute('position',at);g.setAttribute('to',to);g.setAttribute('side',new BufferAttribute(side,2));g.setIndex(order)
  const u={show:{value:0},now:kit.air.now,glow:{value:1}}
  const thread=new Mesh(g,new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:u,
    vertexShader:'attribute vec3 to;attribute vec2 side;varying vec2 q;void main(){vec3 p1=(modelMatrix*vec4(position,1.)).xyz,e=cameraPosition-p1,c=cross(e,to);c/=max(length(c),1e-5);q=side;gl_Position=projectionMatrix*viewMatrix*vec4(p1+c*side.y*length(e)*.0062,1.);}',
    fragmentShader:'uniform float show,now,glow;varying vec2 q;void main(){float a=exp(-q.y*q.y*40.)*1.1+exp(-q.y*q.y*5.)*.12;a*=smoothstep(0.,.004,show-q.x)*(.75+.35*sin(q.x*40.-now*5.));gl_FragColor=vec4(vec3(1.,.66,.24)*a*glow,1.);}'}))
  thread.frustumCulled=false;thread.layers.set(1);thread.renderOrder=7;root.add(thread)
  const bead=new Mesh(new BufferGeometry(),new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:u,
    vertexShader:'attribute vec2 corner;varying vec2 q;void main(){q=corner;vec4 v=modelViewMatrix*vec4(position,1.);v.xy+=corner*-v.z*.015;gl_Position=projectionMatrix*v;}',
    fragmentShader:'uniform float glow;varying vec2 q;void main(){float r=length(q);gl_FragColor=vec4(vec3(1.,.72,.32)*(exp(-r*r*30.)*2.2+exp(-r*r*5.)*.18)*smoothstep(1.,.7,r)*glow,1.);}'}))
  const beadAt=new BufferAttribute(new Float32Array(48),3);bead.geometry.setAttribute('position',beadAt);bead.geometry.setAttribute('corner',new BufferAttribute(new Float32Array([0,1,2,3].flatMap(()=>[-1,-1,1,-1,1,1,-1,1])),2));bead.geometry.setIndex([0,1,2,3].flatMap(i=>[i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3]));bead.frustumCulled=false;bead.layers.set(1);bead.renderOrder=8;root.add(bead)
  const turns=[0,0,0,0],hinges=Array.from({length:5},()=>new Vector3())
  const place=(i:number,x:number,y:number,z=0)=>new Vector3(x*w,y*h,z).applyMatrix4(list[i].holder.matrix)
  return {root,shown:pictures,turn:i=>turns[i],at:place,
    lamp:i=>place(i,phone?-.104:-.122,phone?.32:.37,.05),
    update(t){
      const off=ease(cues.click,cues.click+.12,t),woke=cues.window+(phone?.4:0),back=ease(woke,woke+.9,t)*(1-ease(62.65,63.35,t)),gone=ease(24.5,25.5,t)
      // In between, and before the camera goes on through it, everything here is dark, and nothing stands behind the words.
      root.visible=t<26.7||t>woke&&t<63.5;if(!root.visible)return
      pictures.draw(t)
      hinges[0].set(phone?aside(phone):-2*w*Math.cos(fold),phone?top:0,-6)
      list.forEach((l,i)=>{
        const open=i?ease(from[i]-.1,from[i]+1.2,t):1,goal=(i%2?-1:1)*fold,shut=i?turns[i-1]+Math.PI:goal,a=turns[i]=mix(shut,goal,open)
        const d=phone?new Vector3(0,-Math.cos(a),-Math.sin(a)):new Vector3(Math.cos(a),0,-Math.sin(a)),len=phone?h:w
        hinges[i+1].copy(hinges[i]).addScaledVector(d,len);l.holder.position.copy(hinges[i]).addScaledVector(d,len/2)
        if(phone)l.holder.rotation.set(a,0,0);else{l.holder.rotation.set(0,a,0);l.holder.position.y=.42+h/2}
        // At the end the last of them wake again, with the film's own window.
        const wakes=t>woke,last=i===3||!phone&&i===2
        l.holder.visible=wakes?last:!i||t>from[i]-.1;l.holder.updateMatrix()
        // Folded, a leaf would lie dark on the one before it. It comes with the swing.
        const come=i?ease(from[i]-.1,from[i]+.45,t):1,wake=wakes?back:i?ease(from[i]+.25,from[i]+1.1,t):ease(.5,1.5,t),dim=wakes?1:mix(1,.74,off)*(1-gone)
        l.pane.set({lit:wake*dim*.95,edge:wakes?.16*back:come*(.25+.5*wake)*mix(1,.2,off)*(1-gone),show:wakes?back:(1-gone)*come})
      })
      posts.forEach((o,i)=>{
        o.position.copy(hinges[i]);if(!phone)o.position.y=.02
        const wakes=t>woke,k=wakes?(phone?i>2:i>1)?back:0:1-ease(24.7,25.7,t)
        o.visible=k>.001&&(wakes||i<2||t>from[Math.min(3,i-1)]-.1);if(phone)o.scale.x=Math.max(k,.001);else o.scale.y=Math.max(k,.001)
      })
      // The thread joins as many tips as there are leaves. While the camera is at the lever it lets go of them.
      const glow=ease(2,2.6,t)*(1-ease(19.7,20.0,t))+ease(23.3,23.8,t)*(1-ease(cues.click,cues.click+.2,t))
      const many=names.filter((_,i)=>i===0||t>from[i]+.7).length,pts=names.map((_,i)=>{const [a,b]=tip(i,t,phone);return place(i,a-.5,.5-b,.075)})
      const show=sat(names.reduce((s,_,i)=>i?s+ease(from[i]+.7,from[i]+1.5,t)/3:s,0)),P=new Vector3(),Q=new Vector3()
      const along=(s:number,o:Vector3)=>{const k=Math.min(2.9999,Math.max(0,s*3)),i=Math.floor(k),f=k-i,a=pts[i],b=pts[i+1];o.lerpVectors(a,b,f);const sag=4*f*(1-f);if(phone){o.x-=.10*sag;o.z+=.18*sag}else{o.y-=.16*sag;o.z+=.30*sag};return o}
      for(let i=0;i<N;i++){along(i/(N-1),P);along(i/(N-1)+.002,Q);for(const j of [0,1]){at.setXYZ(i*2+j,P.x,P.y,P.z);to.setXYZ(i*2+j,Q.x-P.x,Q.y-P.y,Q.z-P.z)}}
      at.needsUpdate=to.needsUpdate=true;u.show.value=show;u.glow.value=glow;thread.visible=many>1&&glow>.01
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){const s=i<many?pts[i]:new Vector3(0,-9,0);beadAt.setXYZ(i*4+j,s.x,s.y,s.z)}
      beadAt.needsUpdate=true;bead.visible=glow>.01
    },
    dispose(){pictures.dispose();for(const l of list)l.pane.dispose();for(const p of posts)p.geometry.dispose();metal.dispose();g.dispose();thread.material.dispose();bead.geometry.dispose();bead.material.dispose()}
  }
}
