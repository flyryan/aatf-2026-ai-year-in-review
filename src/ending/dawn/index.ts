import {Group,Mesh,PlaneGeometry,ShaderMaterial,Matrix3,NoColorSpace,Vector2,Vector3,Vector4,type Texture} from 'three'
import cues from '../../../art/ending/dawn/dawn.json' with {type:'json'}
import type {Paints} from '../../overture/paint.ts'
import {ease,mix} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'
import type {Frame,Kit,Make,Station,Step,View} from '../station.ts'
import {Page,dotSize,dots,size} from '../landing/page.ts'
import {lying} from '../landing/hand.ts'
import {type Box,desk,deskBox,onDesk} from './paint.ts'
import {today} from './edition.ts'
import {card,paper,tube,tubeBox} from './screen.ts'
import {fragmentShader,motes,vertexShader} from './light.ts'

// New Year's morning in the same room. One painting fills the frame. It never
// ends: from `still` on, everything comes back after `round` seconds, so this
// is also the picture behind the end screen for as long as anyone wants.
type Kind='wide'|'tall'
const kindOf=(aspect:number):Kind=>aspect>=1.01?'wide':'tall'
const art:Record<Kind,Box>={wide:[-420,-219.7,1600,900],tall:[0,-742,1000,2040]}
const lit:Record<Kind,Box>={wide:art.wide,tall:[0,-120,1000,900]}
// How much of the painting there is to see: on a tablet that stands, less of the floor.
const room=(aspect:number):Box=>aspect>=1.01?art.wide:aspect>.6?[0,-258,1000,1333.3]:art.tall

// What of the room is in the frame. It comes a little closer, and then breathes.
function framed(t:number,w:number,h:number):Box{
  const aspect=w/h,wide=kindOf(aspect)==='wide',tablet=!wide&&aspect>.6,[X,Y,W,H]=room(aspect)
  let vw=Math.min(wide||tablet?W:948,H*aspect),vh=vw/aspect
  const near=.985-.03*ease(-1.6,cues.still,t)-.003*Math.sin(turn(t)*Math.PI*2)
  vw*=near;vh*=near
  // The page and his face stay in, whatever is cut off. Wide, his tail does too, and
  // what is left is for the window.
  const cx=wide?1172-vw/2:tablet?X+W*.5:vw/2,cy=wide?Math.max(Y+H*.5,652-vh/2):tablet?Y+H*.45:250+.055*vh
  return [Math.max(X,Math.min(X+W-vw,cx-vw/2)),Math.max(Y,Math.min(Y+H-vh,cy-vh/2)),vw,vh]
}
// The sun in art/ending/dawn/room.json. Between where it comes in and where it stays its
// cotangent goes evenly, so the shadows do, too. The desk in metres, and where it is seen.
const cot=[3.1334,3.2709],sunHigh=[12,13.2]
const seenAt=new Matrix3().set(951.03706,-235.2824,-385.27026,19.52853,27.23697,454.09959,.43786,.61069,1)
const speed=.0969,rests=.8
// How far the sun has come. The shadow of the post is on each dot as its note sounds.
export function share(t:number){
  const u=Math.min(1,Math.max(0,(t-cues.dots[2])/rests))
  return Math.max(0,.8+speed*(Math.min(t,cues.dots[2])-cues.dots[1])+speed*rests*(u-u*u/2))
}
const turn=(t:number)=>(t-cues.still)/cues.round
// Where the end screen may stand on this picture, largest place first, as parts
// of the frame. None of it touches his face, the page or the monitor's name.
export function free(w:number,h:number){
  const [x,y,W,H]=framed(cues.still+cues.round,w,h),wide=w/h>=1.01,in1=.035
  const places:Box[]=wide?[[330,-1e4,690,1e4+78],[568,-1e4,452,1e4+135]]:[[-1e4,-1e4,2e4,1e4-92],[-1e4,w/h>.6?900:1000,2e4,1e4]]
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
  const none=()=>({value:null as Texture|null}),num=()=>({value:0}),uniforms={
    sun:none(),blue:none(),fill:none(),lightA:none(),lightB:none(),desk:none(),tube:none(),glass:none(),
    view:{value:vec()},art:{value:vec()},lightBox:{value:vec()},deskBox:{value:new Vector4(...deskBox)},tubeBox:{value:new Vector4(...tubeBox)},
    ofA:{value:new Vector3()},ofB:{value:new Vector3()},toPage:{value:new Matrix3()},toDesk:{value:seenAt.clone().invert()},
    mote:{value:Array.from({length:motes},vec)},
    dots:{value:[new Vector3(),new Vector3(),new Vector3()]},gleam:{value:new Vector3()},centre:{value:new Vector2()},ray:{value:new Vector2()},sheetSize:{value:new Vector2()},thrown:{value:new Vector2()},pencil:{value:vec()},pencilThrown:{value:new Vector2()},
    upright:num(),home:num(),radius:num(),pixel:num(),shown:num(),rise:num(),day:num(),gold:num(),wakes:num(),breath:num(),nod:num(),tail:num(),ear:num(),turn:num(),card:{value:today.shows==='waiting'?1:0}
  }
  const picture=new Mesh(new PlaneGeometry(),new ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthTest:false,depthWrite:false}))
  picture.frustumCulled=false;picture.renderOrder=900;picture.layers.set(1);group.add(picture)
  const own:Texture[]=[],plain={color:NoColorSpace},sets=new Map<Kind,Record<'sun'|'blue'|'fill'|'desk'|'tube',Texture>&{light:Texture[]}>()
  let page:Page|undefined,screen:((upright:boolean)=>HTMLCanvasElement)|undefined,more:Generator<Step>|undefined,wanted:Kind|undefined,gone=false
  const keep=(t:Texture)=>{own.push(t);return t}
  function *load(kind:Kind):Generator<Step>{
    if(sets.has(kind))return
    const upright=kind==='tall',part=function*(name:string){return keep(yield* kit.texture('ending/dawn/'+kind+name+'.webp',plain))}
    const sun=yield* part(''),blue=yield* part('-blue'),fill=yield* part('-fill'),light=[yield* part('-light-0'),yield* part('-light-1'),yield* part('-light-2')]
    page!.prepare(upright);yield 'work'
    page!.cover(upright);yield 'work'
    const c=desk(page!,upright);yield 'work'
    const g=screen!(upright);yield 'work'
    sets.set(kind,{sun,blue,fill,light,desk:keep(yield* kit.send(c,plain)),tube:keep(yield* kit.send(g,plain))})
  }
  const show=(kind:Kind)=>{
    const s=sets.get(kind)!,u=uniforms,upright=kind==='tall',m=onDesk(upright).inverse()
    u.sun.value=s.sun;u.blue.value=s.blue;u.fill.value=s.fill;u.desk.value=s.desk;u.tube.value=s.tube;u.upright.value=upright?1:0
    u.art.value.set(...art[kind]);u.lightBox.value.set(...lit[kind]);u.sheetSize.value.set(...size(upright))
    u.toPage.value.set(m.a,m.c,m.e,m.b,m.d,m.f,0,0,1)
    dots(upright).forEach(([x,y],i)=>u.dots.value[i].set(x,y,0));u.radius.value=dotSize(upright)
    // What stands `high` metres over the desk throws its shadow this far, on the page's own scale.
    const thrown=(x:number,y:number,high:number)=>{
      const p=onDesk(upright).transformPoint({x,y}),d=new Vector3(p.x,p.y,1).applyMatrix3(u.toDesk.value),far=high/Math.tan(sunHigh[1]*Math.PI/180),a=Math.atan(1/cot[1])
      const q=new Vector3(d.x/d.z+far*Math.cos(a),d.y/d.z-far*Math.sin(a),1).applyMatrix3(seenAt),X=q.x/q.z-p.x,Y=q.y/q.z-p.y
      return [m.a*X+m.c*Y,m.b*X+m.d*Y] as const
    }
    // The sheets are 4 mm thick, the pencil is 6.
    const [W,H]=size(upright),{x,y,angle,long}=lying(upright),X=x+long*Math.cos(angle),Y=y+long*Math.sin(angle)
    u.thrown.value.set(...thrown(W/2,H/2,.004));u.pencil.value.set(x,y,X,Y);u.pencilThrown.value.set(...thrown((x+X)/2,(y+Y)/2,.006))
  }
  // The third dot, as a part of the frame.
  const third=(t:number,w:number,h:number)=>{
    const [x,y,W,H]=framed(t,w,h),phone=kindOf(w/h)!=='wide',d=dots(phone)[2],p=onDesk(phone).transformPoint({x:d[0],y:d[1]})
    return [(p.x-x)/W,(p.y-y)/H] as const
  }
  return {
    group,
    red:{enter,enters:.06,until:arrives},
    says:[[.4,'New Year’s morning. Snow falls over the roofs, and the first sun comes through the windows. Skunky is asleep at his desk, his head on his arms. Beside him lies the page: “2027 will be”, and three red dots.'],
      [cues.wakes+.4,'The old monitor wakes by itself. '+(today.shows==='waiting'?'It shows a test card, and in its circle it is snowing: AI News Daily, January 1, 2027.':'It shows AI News Daily, '+today.date+': “'+today.headline.replace(/[^.?!]$/,'$&.')+'”')]],
    stills:[[-1.6,3.4],[4.6,cues.still]],
    hall:()=>0,
    *prepare():Generator<Step>{
      let art:{crest:HTMLImageElement,stock:HTMLImageElement,desk:HTMLImageElement,shown:HTMLImageElement}|undefined,failed:unknown
      Promise.all([kit.picture('brand/aatf.webp'),kit.picture('overture/stock.webp'),kit.picture('overture/desk.webp'),kit.picture(today.shows==='waiting'?'ending/dawn/town.webp':today.cover)]).then(([crest,stock,desk,shown])=>{art={crest,stock,desk,shown}},e=>{failed=e??Error('dawn')})
      while(!art){if(failed)throw failed;yield 'wait'}
      page=new Page(art as unknown as Paints)
      const {crest,shown}=art
      screen=upright=>today.shows==='waiting'?card(crest,shown,upright):paper(crest,shown,today,upright)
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
      const T=Math.PI*2*turn(t),[a,b,c]=cues.dots,live=low?0:1,seen=framed(t,w,h),set=sets.get(kind)
      u.view.value.set(...seen);u.pixel.value=seen[3]/h;u.centre.value.set(...third(t,w,h))
      u.shown.value=ease(-1.45,.9,t);u.turn.value=turn(t)-Math.floor(turn(t))
      // The light comes once, everywhere at the same moment: first rose, then gold.
      u.day.value=ease(cues.sun[0],cues.sun[0]+3.2,t);u.gold.value=ease(cues.sun[0]+1.4,cues.sun[0]+6,t);u.rise.value=ease(-1,9,t)
      const way=share(t),at=way*8,i=Math.min(7,Math.floor(at)),f=at-i,of=(v:Vector3,k:number,x:number)=>{v.set(+(k%3===0),+(k%3===1),+(k%3===2)).multiplyScalar(x)}
      if(set){u.lightA.value=set.light[Math.floor(i/3)];u.lightB.value=set.light[Math.floor((i+1)/3)]}
      of(u.ofA.value,i,1-f);of(u.ofB.value,i+1,f)
      const C=mix(cot[0],cot[1],way);u.ray.value.set(C,Math.sqrt(1+C*C)*Math.tan(mix(sunHigh[0],sunHigh[1],way)*Math.PI/180))
      // Dust in the sun: each mote on a way of its own, back where it was after a round.
      u.mote.value.forEach((v,i)=>{
        const z=rand(i*7.3+3),sparkle=.35+.65*(.5+.5*Math.sin(T*(2+Math.floor(z*4))+i*3))**3
        v.set(900*rand(i*3.1+1)-60+38*Math.sin(T+i*2.1)+13*Math.sin(T*3+i),520*rand(i*5.7+2)+40+30*Math.cos(T+i*1.3)+11*Math.sin(T*2+i*4),1/(.8+1.5*z),sparkle)
      })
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
