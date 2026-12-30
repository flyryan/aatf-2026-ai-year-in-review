import {Group,Mesh,PlaneGeometry,ShaderMaterial,Matrix3,NoColorSpace,Vector2,Vector3,Vector4,type Texture} from 'three'
import cues from '../../../art/ending/dawn/dawn.json' with {type:'json'}
import place from '../../../art/ending/dawn/room.json' with {type:'json'}
import type {Paints} from '../../overture/paint.ts'
import {ease,mix} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'
import type {Frame,Kit,Make,Station,Step,View} from '../station.ts'
import {Page,dotSize,dots,size} from '../landing/page.ts'
import {lying} from '../landing/hand.ts'
import {upright} from '../shape.ts'
import {type Box,onDesk,onSheet,sheetBox} from './paint.ts'
import {desk,pane,through} from './place.ts'
import {today} from './edition.ts'
import {card,paper,tube,tubeBox} from './screen.ts'
import {fragmentShader,motes,vertexShader} from './light.ts'

// New Year's morning in the same room. One painting fills the frame. It never
// ends: from `still` on, everything comes back after `round` seconds, so this
// is also the picture behind the end screen for as long as anyone wants.
type Kind='wide'|'tall'
const kindOf=(aspect:number):Kind=>upright(aspect)?'tall':'wide'
const art:Record<Kind,Box>={wide:[-420,-219.7,1600,900],tall:[0,-742,1000,2040]}
const lit:Record<Kind,Box>={wide:art.wide,tall:[0,-120,1000,900]}
// He on his own, in each of the two.
const his:Record<Kind,Box>={wide:[500,130,680,550],tall:[490,130,510,690]}
// How much of the painting there is to see: on a tablet that stands, less of the floor.
const room=(aspect:number):Box=>!upright(aspect)?art.wide:aspect>.74?[0,-258,1000,1333.3]:art.tall
// Where the page lies, all around.
const around=(kind:Kind)=>{const c=place.pad[kind].corners,[x,y]=[0,1].map(i=>c.map(p=>p[i]));return {left:Math.min(...x),top:Math.min(...y),low:Math.max(...y)}}
// How low the three dots reach that the sun strikes, on a page that lies wide.
let lowest=0
const struck=()=>lowest||=Math.max(...dots(false).map(([x,y])=>through(onDesk(false),x,y+dotSize(false)/2)[1]))

// What of the room is in the frame. It comes a little closer, and then breathes.
export function framed(t:number,w:number,h:number):Box{
  const aspect=w/h,wide=kindOf(aspect)==='wide',tablet=!wide&&aspect>.74,[X,Y,W,H]=room(aspect)
  let vw=Math.min(wide||tablet?W:948,H*aspect),vh=vw/aspect
  const near=.985-.03*ease(-1.6,cues.still,t)-.003*Math.sin(turn(t)*Math.PI*2)
  vw*=near;vh*=near
  // His face and the page stay in, whatever is cut off, and the page stays above the film's
  // own bar. Wide, his tail does too, and what is left is for the window. On a phone that
  // stands, the wall over the lamp is for the links of the end, as much as the page allows.
  // Narrower than 4:3 there is no room for his tail as well, and on a very wide screen none for
  // all of the wall. There the page decides.
  const short=Math.max(0,H*4/3*near-vw),top=Math.max(Math.min(46,around('wide').low+6-.92*vh),struck()-.955*vh)
  const cx=wide?1172-vw/2-1.12*short:tablet?X+W*.5:vw/2,cy=wide?Math.max(Y+H*.5,top+vh/2):tablet?Y+H*.45:Math.max(-660,around('tall').low+8-.88*vh)+vh/2
  return [Math.max(X,Math.min(X+W-vw,cx-vw/2)),Math.max(Y,Math.min(Y+H-vh,cy-vh/2)),vw,vh]
}
// The sun of art/ending/dawn/room.json. The cotangent of its height goes evenly, so the
// shadows do, too. The lower bar's shadow leaves the three dots one after the other, from
// left to right, each as its note sounds. Upright they lie a little further away.
const deg=Math.PI/180,cot=(a:number)=>1/Math.tan(a*deg)
export function sunAt(way:number,upright:boolean){
  const {across:[a,b],height}=place.sun,[c,d]=height[upright?'tall':'wide']
  return [mix(a,b,way)*deg,Math.atan(1/mix(cot(c),cot(d),way))] as const
}
// How far it has come: it sets out slowly, goes evenly from the first dot to the last,
// and rests.
const [from,rests]=cues.sun,even=6.5,last=cues.dots[2]
export function share(t:number){
  const a=Math.min(even,Math.max(from,t))-from,b=Math.min(last,Math.max(even,t))-even,c=Math.min(rests,Math.max(last,t))-last
  return (a*a/(2*(even-from))+b+c-c*c/(2*(rests-last)))/((even-from)/2+last-even+(rests-last)/2)
}
const turn=(t:number)=>(t-cues.still)/cues.round
// Where the end screen may stand on this picture, largest place first, as parts
// of the frame: the plain wall over the lamp's arm, left of it, and between the lamp
// and the window. None of it touches his face, the page or the monitor's name.
// Some only do for one of the small forms: the wall and the window beside it, and on a
// phone on its side what lies left of the monitor's picture and of the page.
export interface Free{x:number,y:number,width:number,height:number,only?:'tight'|'side'}
export function free(w:number,h:number):Free[]{
  const [x,y,W,H]=framed(cues.still+cues.round,w,h),wide=!upright(w,h),in1=.035
  const {left,top}=around('wide'),places:(readonly [toX:number,toY:number,only?:Free['only'],fromX?:number])[]=wide?
    [[74,112],[30,368],[665,72,,325],[262,top-8,'side'],[left-8,1e4,'side']]:[[716,-72],[1e4,-72,'tight']]
  return places.map(([u,v,only,a=-1e4])=>{
    const l=Math.max(in1,(a-x)/W),t=in1*w/h*(only?wide?.4:1:wide?1:1.6),r=Math.min(1-in1,(u-x)/W),d=Math.min(1-in1,(v-y)/H)
    return {x:l,y:t,width:r-l,height:d-t,...only&&{only}}
  }).filter(b=>b.width>0&&b.height>0).sort((a,b)=>b.width*b.height-a.width*a.height)
}
// Here the red line comes home: a place in the hall, and the camera turns so
// that it lies exactly on the third dot. All of the line runs into it.
export const enter=[-9,.06,-31] as const,arrives=1.6,takes=.9

export const make:Make=(kit:Kit):Station=>{
  const group=new Group(),vec=()=>new Vector4()
  const none=()=>({value:null as Texture|null}),num=()=>({value:0}),uniforms={
    sun:none(),blue:none(),fill:none(),lightA:none(),lightB:none(),sheet:none(),tube:none(),glass:none(),him:none(),
    view:{value:vec()},art:{value:vec()},lightBox:{value:vec()},sheetBox:{value:vec()},himBox:{value:vec()},tubeBox:{value:new Vector4(...tubeBox)},
    ofA:{value:new Vector3()},ofB:{value:new Vector3()},toPage:{value:new Matrix3()},toDesk:{value:desk.clone().invert()},toWindow:{value:pane.clone().invert()},
    mote:{value:Array.from({length:motes},vec)},
    dots:{value:[new Vector3(),new Vector3(),new Vector3()]},gleam:{value:new Vector3()},centre:{value:new Vector2()},ray:{value:new Vector2()},sheetSize:{value:new Vector2()},thrown:{value:new Vector2()},pencil:{value:vec()},pencilThrown:{value:new Vector2()},
    home:num(),radius:num(),pixel:num(),shown:num(),rise:num(),day:num(),gold:num(),wakes:num(),breath:num(),nod:num(),tail:num(),ear:num(),turn:num(),card:{value:today.shows==='waiting'?1:0}
  }
  const picture=new Mesh(new PlaneGeometry(),new ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthTest:false,depthWrite:false}))
  picture.frustumCulled=false;picture.renderOrder=900;picture.layers.set(1);group.add(picture)
  const own:Texture[]=[],plain={color:NoColorSpace},sets=new Map<Kind,Record<'sun'|'blue'|'fill'|'him'|'sheet'|'tube',Texture>&{light:Texture[]}>()
  let page:Page|undefined,pencil:HTMLImageElement|undefined,screen:((upright:boolean)=>HTMLCanvasElement)|undefined,more:Generator<Step>|undefined,wanted:Kind|undefined,gone=false
  const keep=(t:Texture)=>{own.push(t);return t}
  function *load(kind:Kind):Generator<Step>{
    if(sets.has(kind))return
    const upright=kind==='tall',part=function*(name:string){return keep(yield* kit.texture('ending/dawn/'+kind+name+'.webp',plain))}
    const sun=yield* part(''),blue=yield* part('-blue'),fill=yield* part('-fill'),him=yield* part('-him'),light=[yield* part('-light-0'),yield* part('-light-1'),yield* part('-light-2')]
    yield* page!.bind(upright);yield 'work'
    const c=onSheet(page!,pencil!,upright);yield 'work'
    const g=screen!(upright);yield 'work'
    sets.set(kind,{sun,blue,fill,him,light,sheet:keep(yield* kit.send(c,plain)),tube:keep(yield* kit.send(g,plain))})
  }
  const show=(kind:Kind)=>{
    const s=sets.get(kind)!,u=uniforms,upright=kind==='tall',flat=onDesk(upright),back=flat.clone().invert()
    u.sun.value=s.sun;u.blue.value=s.blue;u.fill.value=s.fill;u.him.value=s.him;u.sheet.value=s.sheet;u.tube.value=s.tube
    u.art.value.set(...art[kind]);u.lightBox.value.set(...lit[kind]);u.himBox.value.set(...his[kind]);u.sheetBox.value.set(...sheetBox(upright));u.sheetSize.value.set(...size(upright))
    u.toPage.value.copy(back)
    dots(upright).forEach(([x,y],i)=>u.dots.value[i].set(x,y,0));u.radius.value=dotSize(upright)
    // What stands `high` metres over the desk throws its shadow this far, on the page's own scale.
    const [across,height]=sunAt(1,upright),thrown=(x:number,y:number,high:number)=>{
      const [X,Y]=through(u.toDesk.value,...through(flat,x,y)),far=high/Math.tan(height)
      const [a,b]=through(back,...through(desk,X-far*Math.cos(across),Y-far*Math.sin(across)))
      return [a-x,b-y] as const
    }
    // The pad is 4 mm thick, the pencil 6.
    const [W,H]=size(upright),{x,y,angle,long}=lying(upright),X=x+long*Math.cos(angle),Y=y+long*Math.sin(angle)
    u.thrown.value.set(...thrown(W/2,H/2,.004));u.pencil.value.set(x,y,X,Y);u.pencilThrown.value.set(...thrown((x+X)/2,(y+Y)/2,.0058))
  }
  // The third dot, as a part of the frame.
  const third=(t:number,w:number,h:number)=>{
    const [x,y,W,H]=framed(t,w,h),phone=kindOf(w/h)!=='wide',[X,Y]=through(onDesk(phone),...dots(phone)[2])
    return [(X-x)/W,(Y-y)/H] as const
  }
  return {
    group,
    red:{enter,enters:.06,until:arrives,takes,opens:[-1,-.1],
      // From the right, along the row of the dots.
      comes(w,h){const phone=upright(w,h),[x,y]=dots(phone)[2],[a,b]=through(onDesk(phone),x,y),[c,d]=through(onDesk(phone),size(phone)[0],y);return [c-a,b-d]}},
    says:[[.4,'New Year’s morning. Snow falls over the roofs. Skunky is asleep at his desk, his head on his arms, and the first sun comes through the window behind him. Beside him lies the page: “2027 will be”, and three red dots. Next to it, on last year’s turned leaf, lies the red pencil.'],
      [cues.wakes+.4,'The old monitor wakes by itself. '+(today.shows==='waiting'?'It shows a test card, and in its circle it is snowing: AI News Daily, January 1, 2027.':'It shows AI News Daily, '+today.date+': “'+today.headline.replace(/[^.?!]$/,'$&.')+'”')]],
    stills:[[-1.6,3.4],[4.6,cues.sun[1]]],
    hall:()=>0,
    *prepare():Generator<Step>{
      let art:Record<'crest'|'stock'|'shown'|'pencil',HTMLImageElement>|undefined,failed:unknown
      Promise.all([kit.picture('brand/aatf.webp'),kit.picture('overture/stock.webp'),kit.picture(today.shows==='waiting'?'ending/dawn/town.webp':today.cover),kit.picture('ending/landing/arm-pencil.webp')]).then(([crest,stock,shown,pencil])=>{art={crest,stock,shown,pencil}},e=>{failed=e??Error('dawn')})
      while(!art){if(failed)throw failed;yield 'wait'}
      page=new Page(art as unknown as Paints)
      const {crest,shown}=art
      pencil=art.pencil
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
      if(wanted!==kind){wanted=kind;more?.return(undefined);more=load(kind)}
      const next=more!.next()
      if(!next.done)return next.value
      more=undefined;wanted=undefined;return 'work'
    },
    view({t,w,h}:Frame):View{
      const phone=upright(w,h),position:[number,number,number]=[0,phone?3.9:3.3,5.6],fov=phone?58:42,g=Math.tan(fov*Math.PI/360)
      const [x,y]=third(Math.min(t,arrives+takes),w,h),X=(x*2-1)*g*w/h,Y=(1-2*y)*g
      // Which way to look, so that `enter` is seen in the direction (X,Y).
      const dx=enter[0]-position[0],dy=enter[1]-position[1],dz=enter[2]-position[2],far=Math.hypot(dx,dy,dz)
      const up=Math.asin(dy/far*Math.sqrt(1+X*X+Y*Y)/Math.sqrt(1+Y*Y))-Math.atan(Y)
      const forward=Math.cos(up)-Y*Math.sin(up),side=Math.atan2(dx,-dz)-Math.atan2(X,forward)
      return {position,target:[position[0]+Math.sin(side)*Math.cos(up)*10,position[1]+Math.sin(up)*10,position[2]-Math.cos(side)*Math.cos(up)*10],fov,focus:far,blur:0,plain:1}
    },
    update({t,w,h,low}:Frame){
      const u=uniforms,kind=kindOf(w/h)
      if(!sets.has(kind)&&page&&wanted!==kind){wanted=kind;more?.return(undefined);more=load(kind)}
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
      const [across,height]=sunAt(way,kind==='tall');u.ray.value.set(Math.tan(across),Math.tan(height)/Math.cos(across))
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
    dispose(){gone=true;more?.return(undefined);more=undefined;for(const t of own)t.dispose();picture.geometry.dispose();picture.material.dispose()}
  }
}
