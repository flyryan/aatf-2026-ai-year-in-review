import * as T from 'three'
import type {Frame,Make,Station,Step,View} from '../station.ts'
import {cues,lit,lots,onward,town} from './place.ts'
import {flowTable} from '../year/swirl.ts'
import {panes,trails} from './lights.ts'
import {air,houses} from './city.ts'
import {gold,stroke} from './gold.ts'
import {line,type Line} from '../world/line.ts'
import {isTall,words} from './words.ts'
import {ease,mix,track,upright} from './moves.ts'
import {arrival} from '../music/view.ts'

const wide=track([
  // t, position, target, lens
  [-1.6, 0,1.6,2.6,     0,1.55,-10,    40],
  [0,    0,1.6,2.1,     -.3,1.20,-10,  40],
  [2.4,  -.5,1.8,1.7,   -2.5,1.05,-13, 40],
  [6.2,  1.0,1.95,.6,   -3.35,1.55,-14, 39],
  [7.2,  1.3,1.95,.4,   -3.25,1.75,-14, 39],
  [8.4,  1.4,1.9,.3,    -3.15,1.6,-14,  39],
  [9.8,  1.6,1.6,.1,    -1.0,-1.6,-16, 40],
  [11.3, 1.3,.5,-.7,    -.2,-5.0,-20,  41],
  [12.8, .7,-3.2,-7,    0,-9.2,-26,    41]
])
// The window, then the tower, then the city: each step back as large as the
// one before, seen from the same point.
const away=track([[13.2,.30],[13.8,.35],[14.6,.46],[15.2,.86],[16,1.75],[16.8,2.62],[17.6,3.22],[18.4,3.42]])
const through=track([
  [18.4, 0,1.2,4.2,    0,.2,-16,      42],
  [19.4, .1,2.5,4.4,   0,2.9,-15.5,   42],
  [20.9, .3,2.9,3.4,   0,3.1,-15.5,   42],
  [21.7, 3.4,4.0,-5.0, .2,3.1,-15.5,  52],
  [22.4, 3.7,5.0,-9.8, 0,3.1,-15.5,   58],
  [23.0, 1.9,4.7,-12.6,0,3.1,-15.6,   62],
  [23.45,.6,4.0,-14.6, 0,3.1,-17.0,   62],
  [23.9, .2,3.3,-18.0, 0,3.3,-28,     58],
  [24.6, .1,2.3,-30.0, 0,3.0,-44,     48],
  [25.6, 0,1.6,-40,    0,2.35,-51,    40]
])
export function view(f:Frame):View{
  const {t}=f,p=upright(f)
  if(t>=cues.end){
    const v=arrival({...f,t:t-cues.end})
    return {...v,position:[v.position[0],v.position[1],v.position[2]+onward],target:[v.target[0],v.target[1],v.target[2]+onward]}
  }
  if(t>=12.8&&t<18.4){
    // A narrow picture steps back sooner, so that the second window is in it as well.
    const d=Math.exp(away(t)[0])*(1+.5*sat((.72-f.w/f.h)/.24)*ease(14.4,15.15,t)*(1-ease(15.4,16.4,t))),u=ease(14.6,17.8,t),k=ease(12.8,13.3,t)
    const tilt=mix(.02,.40,u),yaw=mix(.10,0,u)
    const l=Math.hypot(tilt,yaw,1)
    const a=[yaw/l*d,-12.5+tilt/l*d+mix(0,.35,u),-27+d/l]
    const v=wide(12.8),z=ease(16.6,18.4,t),g=through(18.4),n=mix(0,1,z)
    // Upright it takes over the lens and the place it is given, and hands on the
    // lens of the flight.
    v[0]*=1-.35*p
    const lens=mix(mix(41,66,p),mix(41,54,p*.8),k)
    const pos=[0,1,2].map(i=>mix(mix(v[i],a[i],k),g[i],n)),to=[0,-12.5,-27].map((c,i)=>mix(mix(v[3+i],c,k),g[3+i],n))
    return {position:pos as [number,number,number],target:to as [number,number,number],fov:mix(lens,mix(g[6],Math.max(62,g[6]+12),p),n),focus:Math.max(.5,d),blur:0}
  }
  const v=t<12.8?wide(t):through(t)
  const position:[number,number,number]=[v[0],v[1],v[2]],target:[number,number,number]=[v[3],v[4],v[5]]
  let fov=v[6]
  // On a 4:3 tablet the model would touch the right edge.
  if(t<9.8)target[0]+=.42*(1-p)*sat((1.62-f.w/f.h)/.29)*ease(2.4,5.2,t)*(1-ease(8.6,9.8,t))
  if(p>0){
    // Upright: the model fills the width, the note stands above it.
    const near=t<12.8
    target[0]=mix(target[0],near?target[0]*.0:target[0]*.7,p)
    if(near){position[0]*=1-.35*p;target[1]+=p*.9*ease(1,3,t)*(1-ease(8,10,t))}
    fov=mix(fov,near?66:Math.max(62,fov+12),p)
    if(t>24){
      // The staff stands lower and further off in an upright picture.
      const to=arrival({...f,t:0}),end=through(cues.end),u=ease(24,cues.end,t)
      fov=mix(fov,to.fov,u)
      for(let i=0;i<3;i++){const on=i===2?onward:0;position[i]+=(to.position[i]+on-end[i])*u;target[i]+=(to.target[i]+on-end[3+i])*u}
    }
  }
  const roll=t>19.4?.10*ease(20.9,22.3,t)*(1-ease(22.6,24.4,t)):0
  return {position,target,fov,roll,focus:t>18?mix(16,4.5,ease(20.9,22.2,t)):t>8?13:9.4,blur:t>18?.10*ease(21,22,t)*(1-ease(24,25.2,t)):.06}
}

// The person's day: 12:43 AM when the note came, 12:56 AM when it was done.
const minutes=(t:number)=>43+Math.round(13*ease(cues.one,cues.whirl+.4,t))
const sat=(x:number)=>Math.max(0,Math.min(1,x))
export const make:Make=kit=>{
  const group=new T.Group()
  const said=words(kit,group,view,8.6,[
    {wide:'First version, rebuilt: a model from Blender',tall:['First version, rebuilt:','a model from Blender'],at:[-.16,-.80,.036],atTall:[-.72,-.535,.052],from:3.4,until:8.9,seen:6,soft:.5},
    {wide:'Only the city’s own lights',tall:'Only the city’s own lights',at:[-.88,-.84,.036],atTall:[-.86,-.80,.052],from:14.4,until:19.5,soft:.25},
    {wide:'In the film, 13 minutes later',tall:'In the film, 13 minutes later',at:[-.88,-.84,.036],atTall:[-.86,-.84,.050],from:19.5,until:22.7,soft:.25}
  ],{text:'You did a 3D model and had the lights go into it, instead of making the swirl with the lights.',
    rows:['You did a 3D model','and had the lights','go into it, instead','of making the swirl','with the lights.'],rowsTall:['You did a 3D model and','had the lights go into it,','instead of making the','swirl with the lights.'],
    at:[-.90,.44,.090],atTall:[-.88,.80,.086],from:cues.note,done:6.0,gone:8.1,over:8.9,seen:6.8,seenTall:7.4},[
    {at:[-.88,.66,.036],atTall:[-.86,.885,.048],seen:6.8,seenTall:7.4,text:()=>'12:43 AM',show:t=>sat((t-2.2)/.5)*sat((8.7-t)/.4)},
    // One light, ten, a hundred, all of them
    {at:[-.88,-.70,.115],atTall:[-.86,-.69,.150],color:[1,.94,.80],text:t=>Math.max(1,lit(t)).toLocaleString('en-US'),unit:['window','windows'],show:t=>sat((t-cues.one)/.1)*sat((19.5-t)/.25)},
    {at:[.88,-.84,.036],atTall:[.86,.885,.048],align:'right',text:t=>'12:'+minutes(t)+' AM',show:t=>sat((t-cues.one)/.3)*sat((22.7-t)/.3)}
  ],[
    // The rows would stand on lit windows.
    {at:[.38,-.79],half:[.80,.26],atTall:[0,-.585],halfTall:[1.15,.17],deep:.62,show:t=>ease(3.3,4.2,t)*(1-ease(8.3,8.9,t))},
    {at:[-.52,-.79],half:[.86,.44],atTall:[-.08,-.75],halfTall:[1.35,.24],deep:.84,show:t=>ease(cues.one-.1,cues.one+.5,t)*(1-ease(19.3,19.9,t))},
    {at:[.79,-.82],half:[.40,.26],atTall:[.66,.90],halfTall:[.6,.12],deep:.62,show:t=>ease(cues.one-.1,cues.one+.5,t)*(1-ease(19.3,19.9,t))}
  ])
  let strike:Line|undefined,reach=[0,0]
  const u:Record<string,T.IUniform>={time:{value:0},aspect:{value:1.78},focus:{value:10},blur:{value:0},table:{value:null},lastRow:{value:1},
    lit:{value:0},flying:{value:0},calm:{value:new T.Vector2()},power:{value:1},night:{value:1},warm:{value:0}}
  const goldPower={value:1},turned={value:0},goldUniforms={...u,power:goldPower,turned}
  let map:T.DataTexture|undefined
  let model:ReturnType<typeof gold>|undefined
  const parts:T.Mesh[]=[]
  const add=(m:T.Mesh)=>{m.layers.set(1);parts.push(m);group.add(m);return m}
  let lamps:T.Mesh|undefined,lines:T.Mesh|undefined
  function* prepare():Generator<Step>{
    lots();yield 'work'
    town();yield 'work'
    map=yield* flowTable();const rows=map.image.height;u.table.value=map;u.lastRow.value=rows-1;yield 'work'
    add(air(u));add(houses(u));yield 'work'
    model=gold(goldUniforms,rows,Math.min(innerWidth,innerHeight)<500);add(model.mesh);add(model.dust);yield 'work'
    lines=add(trails(u));yield 'work'
    lamps=add(panes(u));yield 'work'
    const {width:w,height:h}=kit.renderer.domElement,f={t:0,lasts:25.6,time:0,w,h,phone:w<h,low:false}
    yield* said.making(f);said.place(f);yield 'work'
    pencil(isTall(f));yield 'work'
  }
  // From the note's last letter one stroke up through the model.
  function pencil(high:boolean){
    strike?.root.removeFromParent();strike?.dispose()
    // Upright, the note stands above the model, and the stroke comes down.
    turned.value=high?1:0
    const e=said.end(),a=new T.Vector3(...stroke[high?'to':'from']),b=new T.Vector3(...stroke[high?'from':'to']),d=b.clone().sub(a)
    const on=(k:number)=>a.clone().addScaledVector(d,k)
    // The pencil swings back a little, then goes through in one go.
    const back=e.clone().lerp(a,.5).add(new T.Vector3(.1,-.42,0))
    const k0=high?Math.max(.05,(e.x+1.15-a.x)/d.x):0
    const points=high?[e,e.clone().add(new T.Vector3(.35,-.10,0)),e.clone().lerp(on(k0),.62).add(new T.Vector3(.26,.12,0)),on(k0),on(k0+.05),on(.4),on(.6),on(.8),on(1)]:[e,e.clone().add(new T.Vector3(.16,-.22,0)),back,a.clone().addScaledVector(d,-.035).add(new T.Vector3(-.16,-.05,0)),on(0),on(.12),on(.35),on(.6),on(.85),on(1)]
    strike=line(kit,{points:points.map(p=>[p.x,p.y,p.z] as const),width:.034,unrest:.35,seed:19})
    strike.root.traverse(o=>o.layers.set(o.userData.over?3:1));group.add(strike.root)
    // How many metres it takes to the beginning of the stroke
    let best=1e9;reach=[0,strike.length]
    for(let m=0;m<strike.length;m+=.03){const q=strike.at(m).distanceTo(on(k0));if(q<best){best=q;reach[0]=m}}
  }
  function update(f:Frame){
    const {t}=f
    if(said.update(f)||!strike)pencil(isTall(f))
    if(strike){
      const go=t<cues.stroke?reach[0]*ease(6.2,7.1,t):mix(reach[0],reach[1],sat((t-cues.stroke)/stroke.time))
      strike.set(f.low?t>cues.stroke?reach[1]:0:go,reach[1]*ease(8.3,9.5,t),.25,1)
      strike.root.visible=t>6.2&&t<9.6
    }
    u.time.value=t;u.aspect.value=f.w/f.h
    const v=view(f)
    u.focus.value=v.focus??10;u.blur.value=0
    u.lit.value=t<cues.hundred?0:ease(cues.hundred,cues.lift+.3,t)*.96
    u.flying.value=ease(cues.lift+.5,cues.lift+3,t)*(1-ease(cues.flat,cues.end-.4,t))
    // The sky follows the city's own light.
    const first=ease(-1.6,1.6,t)*(1-ease(cues.dark+.2,cues.black-.1,t))
    u.night.value=t<cues.black?first:ease(cues.thousands,cues.lift+.5,t)*(1-.75*ease(cues.flat-.6,cues.end-.2,t))
    u.warm.value=.4*u.flying.value
    // The lights leave the words alone, as long as there are any.
    const calm=(.55*ease(16.6,17.3,t)+.45*ease(20.4,21.2,t))*(1-ease(22.75,23.1,t));(u.calm.value as T.Vector2).set(calm,isTall(f)?calm:0)
    u.power.value=1-ease(cues.flat-.2,cues.end-.3,t)
    goldPower.value=.55+.45*ease(1.4,3.4,t)
    const has=t>.5&&t<cues.black-.8
    if(model){model.mesh.visible=has&&t<cues.dark+.6;model.dust.visible=t>cues.stroke&&t<cues.black}
    if(lines)lines.visible=t<cues.settle||t>cues.lift
    if(lamps)lamps.visible=t<cues.end
  }
  const station:Station={group,prepare,view,update,early:1.6,late:0,
    hall:()=>0,
    // The line comes over from the water and becomes the first letter.
    get red(){
      if(said.note&&strike){const p=said.end(0);return {enter:[p.x,p.y,p.z] as const,until:cues.note}}
      return {enter:[-5,2.8,-7.5] as const,until:cues.note}
    },
    stills:[[0,6.35],[cues.stroke,8.0],[cues.dark,11.3],[13.1,13.5],[cues.one,14.4],[cues.ten,15.96],[cues.hundred,16.79],[cues.thousands,17.75],[19.2,20.9],[cues.flat,25.55]],
    says:[[.5,'The swirl of lights in the opening.'],[2.4,'Ryan’s note, 12:43 AM: You did a 3D model and had the lights go into it, instead of making the swirl with the lights.'],[3.4,'First version, rebuilt: a model from Blender.'],
      [13.8,'1 window. Only the city’s own lights.'],[17.6,'10,000 windows.'],[19.5,'In the film, 13 minutes later.']],
    dispose(){
      said.dispose();strike?.dispose()
      for(const m of parts){m.geometry.dispose();(m.material as T.Material).dispose()}
      map?.dispose()
      group.clear()
    }}
  return station
}
