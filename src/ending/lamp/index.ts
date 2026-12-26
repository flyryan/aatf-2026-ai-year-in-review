import {AdditiveBlending,Group,Matrix4,Mesh,PlaneGeometry,ShaderMaterial,Vector3} from 'three'
import {upright} from '../shape.ts'
import type {Frame,Kit,Make,Station,View} from '../station.ts'
import type {Step} from '../../overture/shaders.ts'
import {line,type Line} from '../world/line.ts'
import {writing,type Note} from '../world/note.ts'
import {lettering,gold,cream,type Label} from '../world/label.ts'
import {moment} from '../world/moment.ts'
import {lights} from '../landing/rake.ts'
import {track} from '../swirl/moves.ts'
import {Leaving} from '../films/glow.ts'
import {landings} from '../year/city.ts'
import {leads} from '../path.ts'
import {cues,ease,mix,sat} from './cues.ts'
import {aside,leaves} from './leaves.ts'
import type {Shown} from './shown.ts'
import {pages,middle} from './pages.ts'
import {gather,gilt,light,willow,windows} from './burst.ts'
import {rand} from '../../stage/math.ts'

type Ask='ask1'|'ask2'|'ask3'|'ask4'|'ask5'|'ask6'|'ask7'
const V=(x:number,y:number,z:number)=>new Vector3(x,y,z)
// He puts out the lamp, four times at once, and the word on the page waits for the right light.
// time, eye, look, field of view, how soft
type K=readonly[number,number,number,number,number,number,number,number,number]
const wide=track([
  [-1.6,-2.75,1.75,1.6,-2.75,1.7,-6,42,.10],[1,-2.02,1.64,-1.7,-1.90,1.46,-6,42,.10],[6.9,-1.80,1.62,-1.6,-1.66,1.45,-6,42,.10],[8.7,-.06,1.61,-1.7,.08,1.45,-6,42,.10],
  [12.6,.12,1.61,-1.6,.26,1.45,-6,42,.10],[14.4,1.64,1.62,-1.75,1.76,1.45,-6,42,.10],[19.3,1.78,1.62,-1.65,1.90,1.45,-6,42,.10],[20.8,1.95,1.58,-1.95,2.02,1.43,-6.05,41,.08],
  [21.7,2.36,1.30,-5.02,2.60,1.26,-6.33,40,.05],[21.85,2.36,1.3,-5,2.6,1.26,-6.33,40,0.05],[22.116,2.335,1.304,-4.937,2.571,1.262,-6.326,40.02,0.05034],[22.383,2.251,1.316,-4.729,2.476,1.267,-6.314,40.1,0.05146],
  [22.649,2.083,1.341,-4.313,2.285,1.277,-6.289,40.25,0.05371],[22.915,1.818,1.38,-3.657,1.986,1.294,-6.25,40.48,0.05726],[23.181,1.468,1.431,-2.789,1.588,1.316,-6.199,40.8,0.06195],[23.447,1.003,1.5,-1.638,1.061,1.345,-6.13,41.21,0.06817],
  [23.714,0.4091,1.587,-0.1662,0.3878,1.382,-6.043,41.74,0.07613],[23.98,0.12,1.63,0.55,0.06,1.4,-6,42,0.08],[24.4,.10,1.64,.66,.06,1.40,-6,42,.08],[25,.75,2.2,1.6,1.4,1.0,-4.6,42,.08],
  [26.2,4.30,3.16,.66,4.31,.02,.13,45,.04],[36.9,4.315,3.08,.62,4.315,.02,.13,45,.04],[39.1,4.36,1.52,1.88,4.20,.36,.0,42,.04],[49,4.40,1.46,1.80,4.22,.36,.0,42,.04],
  [51.4,4.40,1.22,1.52,4.24,.31,-.10,43,.04],[53.2,4.39,1.18,1.48,4.26,.31,-.14,43,.04],[55.2,4.10,.84,1.28,4.98,-.04,-1.45,61,.05],[57.6,4.07,.80,1.17,5.01,-.12,-1.55,64,.05],
  [59.2,4.06,.79,1.14,5.0,-.12,-1.57,64,.05],[60.8,1.95,1.50,-1.30,1.04,1.12,-6,45,.04],[62.5,1.9,1.52,-1.5,1.06,1.14,-6.2,45,.04],[64,4.0,1.66,-3.4,3.4,1.95,-12,44,.05],
  [66,4.4,1.9,-10,2,2.2,-22,42,.06]
] as K[])
const tall=track([
  [-1.6,4.9,5.6,1.6,4.9,5.4,-6,56,.10],[1,4.9,5.0,-1.35,4.9,4.70,-6,56,.10],[6.9,4.9,4.9,-1.3,4.9,4.58,-6,56,.10],[8.7,4.9,3.9,-1.35,4.9,3.42,-6,56,.10],
  [12.6,4.9,3.8,-1.3,4.9,3.32,-6,56,.10],[14.4,4.9,2.95,-1.3,4.9,2.35,-6,56,.10],[19.3,4.9,2.85,-1.3,4.9,2.25,-6,56,.10],[20.8,4.9,2.35,-1.45,4.88,1.95,-6,55,.08],
  [21.7,4.66,.98,-4.05,4.62,.90,-6,52,.05],[21.85,4.66,0.98,-4.03,4.62,0.9,-6,52,0.05],[22.116,4.664,1.019,-3.962,4.624,0.9394,-6,52.12,0.05044],[22.383,4.675,1.142,-3.742,4.637,1.066,-6,52.5,0.05186],
  [22.649,4.697,1.379,-3.322,4.663,1.308,-6,53.22,0.05457],[22.915,4.728,1.727,-2.704,4.7,1.664,-6,54.28,0.05856],[23.181,4.768,2.156,-1.944,4.746,2.102,-6,55.59,0.06346],[23.447,4.816,2.683,-1.008,4.802,2.642,-6,57.2,0.0695],
  [23.714,4.873,3.31,0.1045,4.869,3.283,-6,59.11,0.07667],[23.98,4.9,3.6,0.62,4.9,3.58,-6,60,0.08],[24.4,4.9,3.60,.70,4.9,3.58,-6,60,.08],[25,4.85,4.3,.9,4.75,2.4,-3.4,60,.08],
  [26.2,4.42,5.72,.95,4.415,.02,.10,60,.04],[36.9,4.415,5.62,.92,4.415,.02,.10,60,.04],[39.1,4.60,1.92,1.72,4.42,.24,-.02,60,.04],[49,4.62,1.86,1.66,4.42,.24,-.02,60,.04],
  [51.4,4.50,1.66,1.56,4.44,.28,-.10,60,.04],[53.2,4.48,1.62,1.54,4.46,.28,-.14,60,.04],[55.2,3.78,1.40,1.56,5.02,.36,-1.02,69,.05],[57.6,3.73,1.34,1.45,5.09,.32,-1.04,70,.05],
  [59.2,3.72,1.33,1.42,5.08,.32,-1.06,70,.05],[61.1,5.35,1.5,-.95,4.90,1.50,-6,50,.04],[62.5,5.32,1.5,-1.15,4.90,1.52,-6.2,50,.04],[64,6.4,1.72,-3.4,5.2,2.05,-12,52,.05],
  [66,5.4,2.0,-10,2,2.4,-22,56,.06]
] as K[])
export function view(f:Pick<Frame,'t'|'w'|'h'>):View{
  const a=f.w/f.h,up=upright(f.w,f.h),[ex,ey,ez,ax,ay,az,fov,blur]=(up?tall:wide)(f.t),base=up?9/19.5:16/9
  const lens=2*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(.8,Math.min(1.2,Math.max(1,base/a))))*180/Math.PI
  return {position:[ex,ey,ez],target:[ax,ay,az],fov:lens,blur,focus:Math.hypot(ex-ax,ey-ay,ez-az)}
}
// All of it for one shape of screen. Upright and wide have other glass, other pages and other rows.
interface Built{readonly phone:boolean,readonly group:Group,readonly shown:Shown,update(f:Frame):void,dispose():void}
function* build(kit:Kit,phone:boolean):Generator<Step,Built>{
  const group=new Group(),ends:(()=>void)[]=[],keep=<T extends {dispose():void}>(o:T)=>{ends.push(()=>o.dispose());return o}
  let done=false
  try{
    const screen=keep(yield* leaves(kit,phone));group.add(screen.root);const own=screen.shown
    const nine=keep(yield* pages(kit,phone));group.add(nine.root)
    const from=lights(phone),deg=(low:number)=>Math.round(Math.atan(1/low)*180/Math.PI),[burstAt,lampAt]=[deg(from.burst.at(2)!),deg(from.lamp.at(2)!)]
    // The middle of the word, and where the light of a rocket outside comes from.
    const mid=nine.place(4),W=V(mid.x-.02,.02,mid.z+nine.h*(phone?.18:.20)),u=V(13.2-W.x,0,-10.45-W.z).normalize(),R=phone?.84:1.0
    const arc=(a:number)=>W.clone().addScaledVector(u,R*Math.cos(a)).setY(.02+R*Math.sin(a)),rad=Math.PI/180
    const far=W.clone().addScaledVector(u,62).setY(62*Math.tan(12*rad))
    // The one light: out of the lamp, low over all nine, round the page's arc, and out through the window.
    screen.update(cues.sets);const start=screen.lamp(3)
    // It comes in from the wall, goes down beside the three rows and waits there, low, till the page is chosen.
    const g=nine.grid,right=g.x+g.w/2,edge=phone?.09:.14,down=arc(12*rad),row=(i:number)=>g.z+(i-1)*g.pitch
    const path=track([[cues.sets,start.x,start.y,start.z],[25.15,mix(start.x,right,.55),1.5,-3.4],[cues.rows[0]+.05,right+edge,.30,row(0)],[cues.rows[1]+.05,right+edge,.26,row(1)],[cues.rows[2]+.05,right+edge,.26,row(2)],[29.5,right+edge,.30,row(1)],[31.4,right+edge,.30,row(0)],[33.6,right+edge*.8,.26,row(2)+g.pitch*.16],[36.8,right+edge*.8,.27,row(2)+g.pitch*.12],[37.8,mix(right,down.x,.5),.30,mix(row(2),down.z,.55)],[cues.page[1],down.x,down.y,down.z],[cues.page[1]+1,down.x,down.y,down.z]])
    const angle=(t:number)=>rad*mix(mix(12+4*Math.sin(Math.PI*sat((t-40)/4.4))**2,lampAt,ease(cues.up[0],cues.up[1],t)),12,ease(cues.down[0],cues.down[1],t))
    const way=(t:number)=>{
      if(t>=cues.rocket)return W.clone().addScaledVector(u,62).setY(mix(-6,far.y,1-(1-sat((t-cues.rocket)/(cues.burst-cues.rocket)))**1.7)).add(V(Math.sin(t*3)*.25,0,0))
      if(t<cues.page[1]){const [x,y,z]=path(Math.max(t,cues.sets));return V(x,y,z)}
      if(t<cues.goes[0])return arc(angle(t))
      const g=sat((t-cues.goes[0])/(cues.goes[1]-cues.goes[0]))
      return arc(12*rad).addScaledVector(u,38*g*g*g+1.2*g*g).setY(.02+R*Math.sin(12*rad)+(g*g*.5+7.2*g*g*g))
    }
    const home=V(0,0,0),dust=keep(gather(40,i=>V(aside(phone)+(phone?-4+8*rand(i*2.7):-8.5+11*rand(i*2.7)),(phone?3:.9)+4.6*rand(i*5.1),-1.6-3.2*rand(i*1.9)),home,i=>[-1.6+.9*rand(i*8.3),.35+1.05*rand(i*6.1)]));group.add(dust.root)
    screen.update(18.6);const spots=Array.from({length:22},(_,i)=>screen.at(3,(phone?.12:.08)+.38*rand(i*3.3),-.05+.5*rand(i*5.9),.05));
    const out=keep(new Leaving(spots,landings().map(([x,y,z,at])=>[x+leads.lamp[0],y,z+leads.lamp[1],at]),cues.leaves,20*3.2));group.add(out.root)
    const one=keep(light(way)),fire=keep(willow(far));group.add(one.root,fire.root);yield 'work'
    // Its light on the lacquer, through the one window.
    const floorU={ink:{value:V(0,0,0)},to:{value:V(u.x,Math.tan(12*rad),u.z)}}
    const floor=new Mesh(new PlaneGeometry(26,30).rotateX(-Math.PI/2),new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:floorU,
      vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`uniform vec3 ink,to;varying vec3 w;${windows}void main(){float s=(13.2-w.x)/to.x;vec3 r=reflect(normalize(w-cameraPosition),vec3(0.,1.,0.));float g=pow(max(0.,dot(r,normalize(to))),60.);float a=s<0.?0.:win((w+to*s).zy,1.15,0.);gl_FragColor=vec4(ink*a*(.020+.10*g),1.);}`}))
    floor.position.set(0,.004,-6);floor.layers.set(1);floor.renderOrder=-40;group.add(floor);ends.push(()=>{floor.geometry.dispose();floor.material.dispose()})
    yield 'work'
    // The arc his light takes over the page, with the two places that count.
    const bow=keep(gilt(48,.0034)),ray=keep(gilt(12,.0026)),mark=[12,lampAt].map(a=>{const m=keep(gilt(4,.0034)),r=(k:number)=>W.clone().addScaledVector(u,R*k*Math.cos(a*rad)).setY(.02+R*k*Math.sin(a*rad));m.points([.93,.98,1.02,1.07].map(r));group.add(m.root);return m})
    bow.points(Array.from({length:48},(_,i)=>arc(rad*mix(12,lampAt,i/47))));group.add(bow.root,ray.root)
    const ring:Line=keep(line(kit,{points:Array.from({length:44},(_,i)=>{const a=-2.2+i/43*6.75,k=1+.02*Math.sin(i*.7);return [g.x+Math.cos(a)*(g.pw*.5+(phone?.05:.07))*k*1.04,.05,g.z+Math.sin(a)*(g.ph*.5+(phone?.09:.10))*k*1.05] as const}),width:.026,seed:4}));group.add(ring.root)
    yield 'work'
    const label=function*(text:string|string[],size:number,font='600 Jet',color:readonly[number,number,number]=cream,align:'left'|'center'|'right'='left'){const l=keep(yield* lettering(kit,{text,size,font,color,align}));group.add(l.root);return l}
    const both=function*(a:string,b:string){return [yield* label(a,phone?.135:.155,'900 Gotham'),yield* label(b,phone?.092:.098,'600 Jet',gold)] as [Label,Label]}
    const caps:[Label,Label][]=[]
    for(const [a,b] of [['Study clip','Seedance 2.6'],['3D figure','Blender'],['Painting','Nano Banana 3'],['In the film','Code']] as const)caps.push(yield* both(a,b))
    const study=yield* both('Light study','Blender')
    const write=function*(text:string,rows:string[],size:number){const n:Note=keep(yield* writing(kit,{text,rows,width:9,size}));group.add(n.root);return n}
    // What he wrote on December 25, in his words: '...' stands where something is left out.
    const ask=function*(id:Ask,at:number,rows:string[],size:number,date:number){return {id,words:yield* write(rows.join(' '),rows,size),date:yield* label(moment(25,at,phone),date,'600 Jet',gold)}}
    const big=phone?.24:.20,small=phone?.10:.085
    const first=[
      yield* ask('ask1',102,phone?['I recommend feeding','a keyframe to Seedance','and getting an','animation of that.']:['I recommend feeding','a keyframe to','Seedance and getting','an animation of that.'],phone?.215:.19,small),
      yield* ask('ask2',598,['Maybe we have it','be a switch to flip?'],big,small),
      yield* ask('ask3',631,['He is flipping it on,','and he needs','to flip it off.'],big,small)]
    const grid=yield* ask('ask4',695,phone?['Could you show me a grid','of potential examples ranging','from lighter to the outside','border being gone ...?']:['Could you show me a grid of potential examples','ranging from lighter to the outside border being gone ...?'],.1,.045)
    const middle1=yield* ask('ask5',703,['I like this one.','In the middle.'],.1,.045)
    const blend=yield* ask('ask6',704,['I do think you might need','to do a light study ...','If you can make it realistically','only show when the light hits it','properly, that’d be really cool ...',...(phone?['Maybe Blender can help','with that ...?']:['Maybe Blender can help with that ...?'])],.1,.045)
    const fires=yield* ask('ask7',860,['Any way we could show','the paper and light up','the imprint with a firework','hitting in the background?'],.1,.045)
    const say=(a:{id:Ask,words:Note,date:Label},t:number)=>{const [x,y,z]=cues[a.id],gone=ease(z,z+.32,t);a.words.set(sat((t-x)/(y-x)),gone);a.date.set(ease(x-.3,x+.2,t),1-gone);a.words.root.visible=t>x-.4&&t<z+.4;a.date.root.visible=a.words.root.visible}
    const lampL=yield* label('Lamp, '+lampAt+'°',.05,'600 Jet',gold,'left'),fireL=yield* label('Firework, '+burstAt+'°',.05,'600 Jet',gold,'left')
    // No window and no pillar runs through his first note: behind it the hall is dark.
    const calm={value:0},shade=new Mesh(new PlaneGeometry(phone?2.5:2.7,phone?1.5:1.9),new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{calm},
      vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float calm;varying vec2 q;void main(){vec2 e=smoothstep(vec2(0.),vec2(.30),min(q,1.-q));gl_FragColor=vec4(.0035,.0055,.0095,.93*calm*e.x*e.y);}'}))
    shade.position.set(phone?aside(phone)-.32:2.85,phone?1.38:1.98,-5.74);shade.renderOrder=-20;group.add(shade);ends.push(()=>{shade.geometry.dispose();shade.material.dispose()})
    // The same behind his last note while he looks out of the window: the bright floor stops short of it.
    const calm3={value:0},shade3=new Mesh(new PlaneGeometry(1,1),shade.material.clone());shade3.material.uniforms.calm=calm3;shade3.renderOrder=-19;group.add(shade3);ends.push(()=>{shade3.geometry.dispose();shade3.material.dispose()})
    // Words of the second half stand before the eye: nx, ny from -1 to 1, d metres away.
    const m=new Matrix4(),X=V(0,0,0),Y=V(0,0,0),Z=V(0,0,0)
    const eye=(f:Frame)=>{const v=view(f);m.lookAt(V(...v.position),V(...v.target),V(0,1,0));m.extractBasis(X,Y,Z);return v}
    const hang=(o:{root:Group},f:Frame,nx:number,ny:number,scale=1,d=1)=>{
      const v=eye(f),half=Math.tan(v.fov*Math.PI/360)*d;o.root.position.set(...v.position).addScaledVector(Z,-d).addScaledVector(X,nx*half*f.w/f.h).addScaledVector(Y,ny*half);o.root.quaternion.setFromRotationMatrix(m);o.root.scale.setScalar(scale*half/.8284)
    }
    const u1=nine.u as unknown as {sparkAt:{value:Vector3},sparkInk:{value:Vector3},reach:{value:number},burstTo:{value:Vector3},burstInk:{value:Vector3},night:{value:number},rest:{value:number},alone:{value:number}}
    const run=(f:Frame)=>{
      const {t}=f,P=phone
      screen.update(t);home.copy(screen.lamp(0));dust.set(t);out.update(t,f.h)
      caps.forEach(([a,b],i)=>{
        const begin=[cues.study,cues.figure,cues.painting,cues.film][i]+.6,gone=1-ease(cues.click+.3,cues.click+.8,t)
        for(const [l,dy] of [[a,-.19],[b,-.325]] as const){
          // Upright they stand in the free corner of each picture, at the top on the right.
          // The close painting is free only below, under the lever.
          const under=i===2&&t<21.8,room=.07,p=P&&under?screen.at(i,-.5,-.5,.03).add(V(.09,l===a?.30:.165,.05)):P?screen.at(i,.5,.5,.03).add(V(-room-l.width,l===a?-.20:-.335,.05)):screen.at(i,-.5,-.5,.03).add(V(.02,dy,0))
          l.root.position.copy(p);l.root.rotation.y=P?0:screen.turn(i);l.set(f.low?+(t>=begin):ease(begin,begin+.6,t),P&&i>1?gone*(1-(i===2?ease(19.5,19.9,t):ease(cues.near[0]+.2,cues.near[1]-.4,t))+ease(23.35,23.8,t)):gone)
        }
      })
      // Each of the first notes stands where the next leaf will open.
      calm.value=0
      first.forEach((a,i)=>{
        const k=i-2,x=P?aside(P)-.93:2.12+k*1.884,y=P?1.36-k*1.42:2.02,up=i===0?(P?0:.10):i===1?-.10:0;say(a,t)
        a.words.root.position.set(x,y+up,-5.6);a.date.root.position.set(P?x:x+.02,y+up+(P?.30:.32),-5.6)
        const [from,,to]=cues[a.id],much=ease(from-.45,from+.2,t)*(1-ease(to,to+.36,t))
        if(much>0){calm.value=much;shade.position.set(P?aside(P)-.32:2.85+k*1.884,P?1.38-k*1.42:1.98,-5.74)}
      })
      shade.visible=calm.value>.002
      // The second half.
      const squat=!P&&f.w/f.h<1.6
      const night=ease(cues.click+.3,cues.click+2.2,t),alone=ease(37.1,38.6,t);nine.root.visible=t>cues.click+.2
      u1.night.value=night;u1.rest.value=1-ease(36.85,37.4,t);u1.alone.value=alone;nine.grow(ease(37.1,38.7,t))
      const rising=t>=cues.rocket,alive=rising?sat((t-cues.rocket)/.2)*(1-ease(cues.burst-.05,cues.burst+.02,t)):ease(cues.sets-.1,cues.sets+.3,t)*(1-ease(cues.goes[0]+.35,cues.goes[1]-.02,t))
      nine.sweep(t)
      const close=ease(cues.page[0],cues.page[1],t),here=way(t)
      one.set(t,alive*(rising?1.6:1),rising?1.1:mix(.34,.22,close),rising||here.x>13,rising?.5:.55)
      u1.sparkAt.value.copy(group.localToWorld(here.clone()));u1.sparkInk.value.set(1.62,1.44,1.12).multiplyScalar(alive*(rising?0:1)*mix(.12,1.15,alone));u1.reach.value=mix(1.55,1.9,close)
      // The pictures from Blender: which of them, and how much of them is in the page.
      nine.study(own.light(),t>=cues.up[0]&&t<cues.goes[0]?angle(t):12*rad,ease(cues.blender[0],cues.blender[1],t)*(1-ease(cues.film2[0],cues.film2[1],t)))
      if(t>cues.sets&&t<cues.goes[1])kit.lights.spark(group.localToWorld(here.clone()),[.9*alive,.62*alive,.30*alive],.8)
      // One burst: up within three pictures, and from there only down.
      const age=t-cues.burst,flash=age<0?0:(.30*Math.exp(-age*4)+.66*Math.exp(-age*.30))*sat(age/.05)
      fire.set(age);u1.burstTo.value.set(u.x,Math.tan(12*rad),u.z);u1.burstInk.value.set(.96,.74,.43).multiplyScalar(flash);floorU.ink.value.set(1,.72,.36).multiplyScalar(flash)
      if(age>0)kit.lights.spark(group.localToWorld(V(12.2,2.6,-8.6)),[2.2*flash,1.5*flash,.7*flash],3)
      ring.set(ring.length*ease(cues.circle[0],cues.circle[1],t),ring.length*ease(36.8,37.5,t),0,.8)
      const fade=1-ease(51.9,52.3,t);bow.set(0,ease(cues.up[0]-.2,cues.up[1],t),.75*fade);mark[0].set(0,1,ease(45.6,46.0,t)*fade);mark[1].set(0,1,ease(47.6,48.0,t)*fade)
      ray.points(Array.from({length:12},(_,i)=>W.clone().lerp(here,.52+.42*i/11)));ray.set(0,1,.42*ease(45.4,46.0,t)*fade)
      const beside=(l:Label,a:number,dx:number,dy:number,s:number)=>{eye(f);l.root.position.copy(arc(a*rad)).addScaledVector(X,dx).addScaledVector(Y,dy);l.root.quaternion.setFromRotationMatrix(m);l.root.scale.setScalar(s)}
      // Upright it comes down with the eye, from above the leaves to above the nine.
      const head=P?mix(.86,.66,ease(24.8,25.9,t)):.80
      for(const a of [grid,middle1]){say(a,t);const y=a===middle1&&P?mix(.54,.80,ease(cues.page[0],cues.page[1],t)):head;hang(a.words,f,-.90,y,P?.66:squat?.74:.90);hang(a.date,f,-.90,y+(P?.085:.10),P?.86:1)}
      say(blend,t);hang(blend.words,f,P?-.92:-.90,P?.86:.80,P?.56:squat?.66:.78);hang(blend.date,f,P?-.92:-.90,(P?.86:.80)+(P?.075:.105),P?.80:1)
      study.forEach((l,i)=>{hang(l,f,-.90,(P?-.86:squat?.20:-.30)-(i?(P?.042:squat?.075:.095):0),P?.36:.52);l.set(ease(44.9,45.5,t),1-ease(51.4,51.75,t))})
      beside(lampL,lampAt,P?-.13-.8*lampL.width:.08,P?.03:.05,P?.80:.95);lampL.set(ease(cues.up[1]-.3,cues.up[1]+.1,t),fade)
      beside(fireL,burstAt,P?-.10-.72*fireL.width:.08,P?.125:-.03,P?.72:.95);fireL.set(ease(cues.up[0]-.4,cues.up[0],t),fade)
// Over the plain floor. When he comes, it makes room: upright it goes up, wide down.
      const w3=1-ease(62.4,62.72,t),up3=P?mix(.16,.82,ease(59.4,60.9,t)):mix(.105,-.50,ease(59.2,60.5,t)),by3=P?.08:.11;hang(fires.words,f,-.92,up3+(squat?.05*(1-ease(59.2,60.5,t)):0),P?.60:squat?.66:.74);hang(fires.date,f,-.92,up3+by3+(squat?.045*(1-ease(59.2,60.5,t)):0),P?.72:.86)
      calm3.value=.94*ease(59.1,60.2,t)*w3;shade3.visible=calm3.value>.002
      if(shade3.visible){
        const v=eye(f),d=1.05,half=Math.tan(v.fov*Math.PI/360)*d,a=half*f.w/f.h,cx=P?-.30:squat?-.62:-.68,cy=up3+(P?-.02:squat?-.03:-.05)
        shade3.position.set(...v.position).addScaledVector(Z,-d).addScaledVector(X,cx*a).addScaledVector(Y,cy*half);shade3.quaternion.setFromRotationMatrix(m);shade3.scale.set((P?2.0:squat?1.15:1.0)*a,(P?.52:.86)*half,1)
      }
      say(fires,t)
    }
    yield 'work'
    done=true
    return {phone,group,shown:own,update:run,dispose(){for(const e of ends)e()}}
  }finally{if(!done)for(const e of ends)e()}
}
export const make:Make=kit=>{
  const group=new Group()
  let now:Built|undefined,turning:Generator<Step,Built>|undefined,goal=false,gone=false
  const put=(b:Built)=>{const was=now;now=b;group.add(b.group);if(was){group.remove(was.group);was.dispose()}}
  const station:Station={group,early:1.6,late:3.2,says:[
      [.4,'Four leaves of glass stand in the hall, each with the same movement: Skunky puts out the lamp. '+moment(25,102)+'. Ryan’s note: “I recommend feeding a keyframe to Seedance and getting an animation of that.” On the first leaf, a study clip from Seedance 2.6 in single pictures.'],
      [cues.ask2[0],'Ryan’s note, '+moment(25,598)+': “Maybe we have it be a switch to flip?” On the second leaf, a 3D figure from Blender. A gold thread runs from fingertip to fingertip.'],
      [cues.ask3[0],'Ryan’s note, '+moment(25,631)+': “He is flipping it on, and he needs to flip it off.” On the third leaf, a painting by Nano Banana 3: a paw on a small brass lever.'],
      [cues.film,'The fourth leaf: in the film, in code. His paw pulls the lever.'],
      [cues.click,'All four put out the lamp at once.'],
      [24.65,'Ryan’s note, '+moment(25,695)+': “Could you show me a grid of potential examples ranging from lighter to the outside border being gone ...?” Nine pages lie on the floor, and on each the word “faster.” is pressed into the paper in another way.'],
      [cues.ask5[0],'He circles one. Ryan’s note, '+moment(25,703)+': “I like this one. In the middle.”'],
      [cues.ask6[0],'Ryan’s note, '+moment(25,704)+': “I do think you might need to do a light study ... If you can make it realistically only show when the light hits it properly, that’d be really cool ... Maybe Blender can help with that ...?”'],
      [cues.up[0],'Light study in Blender. Under the lamp, from high above, the word cannot be seen. In the low light of a firework it is there.'],
      [cues.ask7[0],'Ryan’s note, '+moment(25,860)+': “Any way we could show the paper and light up the imprint with a firework hitting in the background?”'],
      [cues.burst,'A firework bursts outside the window, and its light brings out the word: “faster.”'],
      [cues.window+.6,'Skunky sits at the window and watches the fireworks over the city.']],
    stills:[[0,7.2],[7.6,12.9],[13.2,19.6],[20.1,21.1],[21.75,22.1],[23.2,23.95],[cues.click,24.25],[24.55,33.2],[33.3,36.8],[38.15,44.4],[45.6,48.8],[49.8,51.6],[53.7,55.8],[cues.burst,57.95],[60.2,61.8]],
    red:{enter:[-3.9,.02,-5.4],until:.8,leave:[5.6,.05,.9],from:62.2},
    *prepare(){
      // A canvas that nobody has sized yet says nothing about its shape.
      const c=kit.renderer.domElement
      put(yield* build(kit,c.width===300&&c.height===150?upright(innerWidth,innerHeight):upright(c.width,c.height)))
      yield 'work'
    },
    // Somebody turned the tablet: the other shape is built beside this one and takes its place.
    turn(w,h){
      const phone=upright(w,h)
      if(!now||gone||now.phone===phone){turning?.return(undefined as never);turning=undefined;return}
      if(!turning||goal!==phone){turning?.return(undefined as never);goal=phone;turning=build(kit,phone)}
      const next=turning.next()
      if(!next.done)return next.value
      turning=undefined;put(next.value);return 'work'
    },
    view,update(f){now?.update(f)},whole:(t,fresh)=>now?.shown.whole(t,fresh)??false,step:(t,next,all)=>now?.shown.step(t,next,all),
    dispose(){gone=true;turning?.return(undefined as never);turning=undefined;now?.dispose();now=undefined}
  }
  return station
}
