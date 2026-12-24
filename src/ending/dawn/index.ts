import {Group,Mesh,PlaneGeometry,ShaderMaterial,Matrix3,NoColorSpace,Vector2,Vector3,Vector4,type Texture} from 'three'
import cues from '../../../art/ending/landing/dawn.json' with {type:'json'}
import type {Paints} from '../../overture/paint.ts'
import {ease,mix} from '../../overture/paint.ts'
import type {Frame,Kit,Make,Station,Step,View} from '../station.ts'
import {Page,dotSize,dots} from '../landing/page.ts'
import {type Box,desk,deskBox,edition,empty,onDesk,tube,tubeBox} from './paint.ts'
import {fragmentShader,vertexShader} from './light.ts'

// New Year's morning in the same room. One painting fills the frame. It never
// ends: from `still` on, everything comes back after `round` seconds, so this
// is also the picture behind the end screen for as long as anyone wants.
type Kind='wide'|'tall'|'phone'
const art:Record<Kind,Box>={wide:[-260,-129.7,1440,810],tall:[0,-258,1000,1333.3],phone:[0,-742,1000,2040]}
const kindOf=(aspect:number):Kind=>aspect>=1.01?'wide':aspect>.6?'tall':'phone'

// What of the room is in the frame. It comes a little closer, and then breathes.
function framed(t:number,w:number,h:number):Box{
  const aspect=w/h,kind=kindOf(aspect),[X,Y,W,H]=art[kind]
  let vw=Math.min(kind==='phone'?948:W,H*aspect),vh=vw/aspect
  const near=.985-.03*ease(-1.6,cues.still,t)-.003*Math.sin(turn(t)*Math.PI*2)
  vw*=near;vh*=near
  // The page and his face stay in, whatever is cut off.
  const cx=kind==='wide'?X+W*.497:kind==='tall'?X+W*.5:vw/2,cy=kind==='wide'?Math.max(Y+H*.5,652-vh/2):kind==='tall'?Y+H*.45:250+.055*vh
  return [Math.max(X,Math.min(X+W-vw,cx-vw/2)),Math.max(Y,Math.min(Y+H-vh,cy-vh/2)),vw,vh]
}
const turn=(t:number)=>(t-cues.still)/cues.round
// A smooth way through given places at given times.
function through(t:number,list:readonly (readonly [number,number])[]){
  if(t<=list[0][0])return list[0][1]
  const n=list.length-1
  if(t>=list[n][0])return list[n][1]
  const i=list.findLastIndex(([at])=>t>=at),[a,x]=list[i],[b,y]=list[i+1],u=(t-a)/(b-a)
  const slope=(k:number)=>k<=0||k>=n?0:(list[k+1][1]-list[k-1][1])/(list[k+1][0]-list[k-1][0])
  const p=slope(i)*(b-a),q=slope(i+1)*(b-a),u2=u*u,u3=u2*u
  return x*(2*u3-3*u2+1)+p*(u3-2*u2+u)+y*(3*u2-2*u3)+q*(u3-u2)
}
// Where the end screen may stand on this picture, largest place first, as parts
// of the frame. None of it touches his face, the page or the monitor's name.
export function free(w:number,h:number){
  const [x,y,W,H]=framed(cues.still+cues.round,w,h),kind=kindOf(w/h),in1=.035
  const places:Box[]=kind==='wide'?[[560,-1e4,2000,1e4+135],[800,-1e4,2000,1e4+240]]:[[-1e4,-1e4,2e4,1e4-92],[-1e4,kind==='tall'?900:1000,2e4,1e4]]
  return places.map(([a,b,u,v])=>{
    const l=Math.max(in1,(a-x)/W),t=Math.max(in1*w/h*(w<h?1.6:1),(b-y)/H),r=Math.min(1-in1,(a+u-x)/W),d=Math.min(1-in1,(b+v-y)/H)
    return {x:l,y:t,width:r-l,height:d-t}
  }).filter(b=>b.width>0&&b.height>0).sort((a,b)=>b.width*b.height-a.width*a.height)
}
// Here the red line comes home: a place in the hall, and the camera turns so
// that it lies exactly on the third dot.
export const enter=[-9,.06,-31] as const,arrives=1.6

export const make:Make=(kit:Kit):Station=>{
  const group=new Group(),vec=()=>new Vector4()
  const uniforms={
    sun:{value:null as Texture|null},blue:{value:null as Texture|null},desk:{value:null as Texture|null},tube:{value:null as Texture|null},glass:{value:null as Texture|null},
    view:{value:vec()},art:{value:vec()},deskBox:{value:new Vector4(...deskBox)},tubeBox:{value:new Vector4(...tubeBox)},empty:{value:new Vector4(...empty)},
    toPage:{value:new Matrix3()},dots:{value:[new Vector3(),new Vector3(),new Vector3()]},gleam:{value:new Vector3()},home:{value:0},radius:{value:1},
    pixel:{value:1},come:{value:0},shown:{value:0},rise:{value:0},warm:{value:0},edge:{value:0},wall:{value:0},wakes:{value:0},breath:{value:0},nod:{value:0},tail:{value:0},ear:{value:0},turn:{value:0},centre:{value:new Vector2()}
  }
  const picture=new Mesh(new PlaneGeometry(),new ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthTest:false,depthWrite:false}))
  picture.frustumCulled=false;picture.renderOrder=900;picture.layers.set(1);group.add(picture)
  const own:Texture[]=[],plain={color:NoColorSpace},sets=new Map<Kind,{sun:Texture,blue:Texture,desk:Texture}>(),desks=new Map<boolean,Texture>()
  let page:Page|undefined,more:Generator<Step>|undefined,wanted:Kind|undefined,gone=false
  const keep=(t:Texture)=>{own.push(t);return t}
  function *load(kind:Kind):Generator<Step>{
    if(sets.has(kind))return
    const sun=keep(yield* kit.texture('ending/landing/dawn-'+kind+'.webp',plain)),blue=keep(yield* kit.texture('ending/landing/dawn-'+kind+'-blue.webp',plain)),phone=kind!=='wide'
    let d=desks.get(phone)
    if(!d){
      page!.prepare(phone);yield 'work'
      page!.cover(phone);yield 'work'
      const c=desk(page!,phone);yield 'work'
      desks.set(phone,d=keep(yield* kit.send(c,plain)))
    }
    sets.set(kind,{sun,blue,desk:d})
  }
  const show=(kind:Kind)=>{
    const s=sets.get(kind)!,phone=kind!=='wide',m=onDesk(phone).inverse()
    uniforms.sun.value=s.sun;uniforms.blue.value=s.blue;uniforms.desk.value=s.desk
    uniforms.art.value.set(...art[kind])
    uniforms.toPage.value.set(m.a,m.c,m.e,m.b,m.d,m.f,0,0,1)
    dots(phone).forEach(([x,y],i)=>uniforms.dots.value[i].set(x,y,0));uniforms.radius.value=dotSize(phone)
  }
  // The third dot, as a part of the frame.
  const third=(t:number,w:number,h:number)=>{
    const [x,y,W,H]=framed(t,w,h),phone=kindOf(w/h)!=='wide',d=dots(phone)[2],p=onDesk(phone).transformPoint({x:d[0],y:d[1]})
    return [(p.x-x)/W,(p.y-y)/H] as const
  }
  return {
    group,
    red:{enter,enters:.06,until:arrives},
    says:[[.4,'New Year’s morning. The lamp is off. Skunky is asleep at his desk, his head on his arms. Beside him lies the page: “2027 will be”, and three red dots.'],
      [cues.wakes+.4,'The old monitor wakes by itself. AI News Daily, January 1, 2027. The place for its picture is still empty. Only the morning light falls into it.']],
    stills:[[-1.6,3.4],[4.6,cues.still]],
    hall:()=>0,
    *prepare():Generator<Step>{
      let art:{crest:HTMLImageElement,stock:HTMLImageElement,desk:HTMLImageElement}|undefined,failed:unknown
      Promise.all([kit.picture('brand/aatf.webp'),kit.picture('overture/stock.webp'),kit.picture('overture/desk.webp')]).then(([crest,stock,desk])=>{art={crest,stock,desk}},e=>{failed=e??Error('dawn')})
      while(!art){if(failed)throw failed;yield 'wait'}
      page=new Page(art as unknown as Paints)
      uniforms.tube.value=keep(yield* kit.send(edition(art.crest),plain))
      uniforms.glass.value=keep(yield* kit.send(tube(),plain))
      // A canvas nobody has sized yet is 300 by 150.
      const c=kit.renderer.domElement,kind=kindOf(c.width===300&&c.height===150?innerWidth/innerHeight:c.width/c.height)
      yield* load(kind);show(kind)
    },
    // Somebody turned the tablet: the same morning, painted for the other shape.
    turn(w,h){
      const kind=kindOf(w/h)
      if(sets.has(kind)||!page||gone)return
      if(wanted!==kind){wanted=kind;more=load(kind)}
      const next=more!.next()
      if(!next.done)return next.value
      more=undefined;wanted=undefined;return 'work'
    },
    view({t,w,h}:Frame):View{
      const phone=w/h<1,position:[number,number,number]=[0,phone?3.9:3.3,5.6],fov=phone?58:42,g=Math.tan(fov*Math.PI/360)
      const [x,y]=third(Math.min(t,2.4),w,h),X=(x*2-1)*g*w/h,Y=(1-2*y)*g
      // Which way to look, so that `enter` is seen in the direction (X,Y).
      const dx=enter[0]-position[0],dy=enter[1]-position[1],dz=enter[2]-position[2],far=Math.hypot(dx,dy,dz)
      const up=Math.asin(dy/far*Math.sqrt(1+X*X+Y*Y)/Math.sqrt(1+Y*Y))-Math.atan(Y)
      const forward=Math.cos(up)-Y*Math.sin(up),side=Math.atan2(dx,-dz)-Math.atan2(X,forward)
      return {position,target:[position[0]+Math.sin(side)*Math.cos(up)*10,position[1]+Math.sin(up)*10,position[2]-Math.cos(side)*Math.cos(up)*10],fov,focus:far,blur:0,plain:1}
    },
    update({t,w,h,low}:Frame){
      const u=uniforms,kind=kindOf(w/h)
      if(!sets.has(kind)&&page&&wanted!==kind){wanted=kind;more=load(kind)}
      if(more&&!gone&&more.next().done){more=undefined;wanted=undefined}
      if(sets.has(kind)&&u.sun.value!==sets.get(kind)!.sun)show(kind)
      const T=Math.PI*2*turn(t),phone=kind!=='wide',[a,b,c]=cues.dots,first=dots(phone),k=phone?.732:1,live=low?0:1
      const seen=framed(t,w,h)
      u.view.value.set(...seen);u.pixel.value=seen[3]/h;u.centre.value.set(...third(t,w,h))
      u.shown.value=ease(-1.45,.9,t);u.turn.value=turn(t)-Math.floor(turn(t))
      u.come.value=ease(cues.sun[0]-.2,cues.sun[0]+1.6,t);u.rise.value=ease(-1,9,t);u.warm.value=.94*ease(cues.sun[0],cues.sun[1],t)+.045*Math.sin(T*2)*ease(cues.still-2,cues.still+4,t)
      // The front edge of the sun is on each dot as its note sounds.
      const over=(i:number)=>first[i][0]+9*k,rest=over(2)+(phone?30:44)
      u.edge.value=through(t,[[cues.sun[0],-1250*k],[a-1.6,over(0)-74*k],[a,over(0)],[b,over(1)],[c,over(2)],[cues.still,rest]])+(low?0:62*k*(.5-.5*Math.cos(T))*ease(cues.still,cues.still+.1,t))
      u.wall.value=through(t,[[cues.sun[0]-.4,-360],[a,150],[c,236],[cues.still,250]])+(low?0:30*(.5-.5*Math.cos(T))*ease(cues.still,cues.still+.1,t))
      const glow=(at:number,s:number)=>t<at-.12?0:s*ease(at-.12,at+.18,t)*Math.exp(-Math.max(0,t-at-.1)/.95)*(1-ease(3.4,4.6,t-at))
      const home=glow(arrives,1.05)
      u.gleam.value.set(glow(a,.62),glow(b,.62),glow(c,.72)+home);u.home.value=ease(arrives-.14,arrives+.10,t)
      const wake=cues.wakes
      u.wakes.value=t<wake?0:.06+.94*ease(wake+.15,wake+2.5,t)
      // Four breaths in one round. In is quicker than out.
      const air=(p:number)=>{const v=(p-Math.floor(p));return v<.42?ease(0,.42,v):1-ease(.46,1,v)}
      const s=turn(t)*4+40
      u.breath.value=live*air(s);u.nod.value=live*air(s-.07)
      u.tail.value=live*(.020*Math.sin(T*2)+.011*Math.sin(T*3+1)+.050*Math.sin(Math.PI*Math.min(1,Math.max(0,((turn(t)-Math.floor(turn(t)))-.62)/.09))))
      // An ear hears the switch, and again once in every round.
      const flick=(x:number)=>x<0||x>.6?0:Math.sin(x*21)*Math.exp(-x*6)
      u.ear.value=live*.16*(flick(t-wake-.12)+(t>cues.still?flick((turn(t)-Math.floor(turn(t)))*cues.round-14.6):0))
    },
    dispose(){gone=true;more=undefined;for(const t of own)t.dispose();picture.geometry.dispose();picture.material.dispose()}
  }
}
