import * as T from 'three'
import type {Frame,Make,Station,Step} from '../station.ts'
import {cues,film,lit,lots,reel,town,whirl} from './place.ts'
import {flowTable} from '../year/swirl.ts'
import {segments} from '../../september/flow-map.ts'
import {moment} from '../world/moment.ts'
import {line,type Line} from '../world/line.ts'
import {upright} from '../shape.ts'
import {panes,trails} from './lights.ts'
import {air,houses} from './city.ts'
import {gold} from './gold.ts'
import {lean,stroke,ways} from './glsl.ts'
import {isTall,words} from './words.ts'
import {drawn,player} from './player.ts'
import {view} from './view.ts'
import {ease,sat} from './moves.ts'
export {view}

// December 19: 12:30 AM the first version, 12:43 AM the note, 12:52 AM the second one, 12:56 AM done.
// 12:52 AM the second note, with only the lights there.
const minutes=(t:number)=>t<cues.faster[0]?43+Math.round(9*ease(cues.one,cues.whirl+1.2,t)):56
// How far before the eye type and pencil stand
const near=8.6
export const make:Make=kit=>{
  const group=new T.Group()
  const said=words(kit,group,view,near,[
    {wide:['First version, rebuilt:','the lights fly into','a model from Blender'],tall:['First version, rebuilt:','the lights fly into','a model from Blender'],at:[-.735,.42,.036],atTall:[-.74,.61,.050],from:3.2,until:9.0,soft:.5},
    {wide:'Only the city’s own lights',tall:'Only the city’s own lights',at:[-.88,-.84,.036],atTall:[-.86,-.80,.052],from:cues.one+.8,until:26.2,soft:.25},
    {wide:'In the film, 4 minutes later',tall:'In the film, 4 minutes later',at:[-.88,-.84,.036],atTall:[-.86,-.84,.050],from:cues.film,until:34.8,soft:.25}
  ],[{text:'You did a 3D model and had the lights go into it, instead of making the swirl with the lights.',
    rows:['You did a 3D model','and had the lights','go into it, instead','of making the swirl','with the lights.'],rowsTall:['You did a 3D model and','had the lights go into it,','instead of making the','swirl with the lights.'],
    at:[-.735,.40,.074],atTall:[-.77,.60,.076],from:cues.note[0],done:cues.note[1],gone:18.9,over:19.6,seen:12},
    {text:'Perfect. Maybe make the swirl a little faster?',
    rows:['Perfect.','Maybe','make the','swirl a','little','faster?'],rowsTall:['Perfect. Maybe make','the swirl a little','faster?'],
    at:[-.88,.40,.080],atTall:[-.86,.70,.100],from:cues.faster[0],done:cues.faster[1],gone:cues.film-.35,over:cues.film}],[
    {at:[-.88,.59,.034],atTall:[-.84,.80,.045],text:()=>moment(19,52),show:t=>sat((t-cues.faster[0]+.05)/.3)*sat((cues.film-.05-t)/.3)},
    {at:[-.735,.60,.034],atTall:[-.74,.72,.045],text:()=>moment(19,30),show:t=>sat((t-2.9)/.5)*sat((9.0-t)/.4)},
    {at:[-.735,.60,.036],atTall:[-.77,.72,.047],seen:12,text:()=>moment(19,43),show:t=>sat((t-cues.note[0]+.3)/.3)*sat((19.4-t)/.4)},
    // One light, ten, a hundred, all of them
    {at:[-.88,-.70,.115],atTall:[-.86,-.69,.150],color:[1,.94,.80],text:t=>Math.max(1,lit(reel(t))).toLocaleString('en-US'),unit:['window','windows'],show:t=>sat((t-cues.one-.24)/.1)*sat((26.2-t)/.25)},
    {at:[.88,-.84,.036],atTall:[.86,.885,.048],align:'right',text:t=>moment(19,minutes(t)),show:t=>t<cues.faster[0]?sat((t-cues.one-.24)/.3)*sat((26.2-t)/.25):sat((t-cues.film)/.3)*sat((34.8-t)/.3)}
  ],[
    // The rows would stand on lit windows.
    {at:[-.62,.42],half:[.62,.52],atTall:[-.1,.68],halfTall:[1.35,.30],deep:.55,show:t=>ease(2.8,3.6,t)*(1-ease(8.6,9.2,t))},
    {at:[-.50,.20],half:[.55,.62],atTall:[0,.52],halfTall:[1.25,.36],deep:.62,show:t=>ease(cues.note[0]-.5,cues.note[0]+.2,t)*(1-ease(18.9,19.6,t))},
    {at:[-.52,-.79],half:[.86,.44],atTall:[-.08,-.75],halfTall:[1.35,.24],deep:.84,show:t=>ease(cues.one-.1,cues.one+.5,t)*(1-ease(34.4,35,t))},
    {at:[.72,-.82],half:[.52,.26],atTall:[.46,.90],halfTall:[.9,.12],deep:.62,show:t=>ease(cues.one-.1,cues.one+.5,t)*(1-ease(34.4,35,t))},
    {at:[-.80,.10],half:[.42,.75],atTall:[-.1,.66],halfTall:[1.35,.26],deep:.62,show:t=>ease(25.9,26.4,t)*(1-ease(cues.film-.3,cues.film+.2,t))}
  ])
  const screen=player(kit)
  group.add(screen.root)
  let ring:Line|undefined,strike:Line|undefined,shape=0
  // The first version stands open here for the lights.
  const mouth=new T.Vector3()
  const u:Record<string,T.IUniform>={time:{value:0},focus:{value:10},blur:{value:0},table:{value:null},lastRow:{value:1},gates:{value:new Float32Array(2*ways)},
    lit:{value:0},flying:{value:0},calm:{value:new T.Vector2()},power:{value:1},night:{value:1},warm:{value:0},dusk:{value:1},glow:{value:1},
    // July's last light, from the horizon up
    evening:{value:[[1.0,.51,.345],[.57,.30,.265],[.100,.120,.225],[.026,.052,.158]].map(c=>new T.Vector3(...c))},
    struck:{value:new T.Matrix4()},cut:{value:new T.Vector4()},shape:{value:1.78}}
  const goldPower={value:1},cityPower={value:1},goldUniforms={...u,power:goldPower},cityUniforms={...u,power:cityPower}
  let map:T.DataTexture|undefined
  let model:ReturnType<typeof gold>|undefined
  const parts:T.Mesh[]=[]
  const add=(m:T.Mesh)=>{m.layers.set(1);parts.push(m);group.add(m);return m}
  let lamps:T.Mesh|undefined,lines:T.Mesh|undefined
  // Which wires those are: on each side the eight that stand closest together.
  function openings(data:Float32Array){
    const row=(i:number)=>data.subarray(4*i*(segments+1),4*i*(segments+1)+4),all:number[]=[]
    for(const side of [0,Math.PI])all.push(...Array.from({length:53},(_,i)=>i).filter(i=>(i%4<2)===(side===0)).sort((a,b)=>Math.abs(row(a)[3]-side+.32)-Math.abs(row(b)[3]-side+.32)).slice(0,ways))
    ;(u.gates.value as Float32Array).set(all)
    mouth.set(0,0,0)
    for(const i of all.slice(ways)){
      const [r,q,z,from]=row(i),a=from+q+.80,back=r*Math.sin(a),high=z*.97
      mouth.add(new T.Vector3(r*Math.cos(a),high*Math.cos(lean)+back*Math.sin(lean),high*Math.sin(lean)-back*Math.cos(lean)).multiplyScalar(whirl.size/ways))
    }
    mouth.add(new T.Vector3(...whirl.at))
    return all
  }
  function* prepare():Generator<Step>{
    lots();yield 'work'
    town();yield 'work'
    map=yield* flowTable();const rows=map.image.height;u.table.value=map;u.lastRow.value=rows-1
    const open=openings(map.image.data as Float32Array);yield 'work'
    add(air(u));add(houses(cityUniforms));yield 'work'
    model=gold(goldUniforms,rows,Math.min(innerWidth,innerHeight)<500,open);add(model.mesh);add(model.dust);yield 'work'
    lines=add(trails(u));yield 'work'
    lamps=add(panes(u));yield 'work'
    yield* screen.prepare()
    const {width:w,height:h}=kit.renderer.domElement,f={t:0,lasts:cues.end,time:0,w,h,phone:upright(w,h),low:false}
    yield* said.making(f);said.place(f);yield 'work'
    pencil(f);yield 'work'
  }
  // What the pencil draws besides the note: a circle around the place where the
  // lights go in, as it is seen while the film stands, and the stroke later.
  const lens=new T.PerspectiveCamera()
  function pencil(f:Frame){
    for(const x of [ring,strike]){x?.root.removeFromParent();x?.dispose()}
    shape=f.w/f.h
    const high=isTall(f),look=(t:number)=>{
      const v=view({...f,t});lens.fov=v.fov;lens.aspect=shape;lens.position.set(...v.position);lens.lookAt(...v.target);lens.updateProjectionMatrix();lens.updateMatrixWorld()
      const half=Math.tan(v.fov*Math.PI/360)*near
      return {half,on:(x:number,y:number)=>lens.localToWorld(new T.Vector3(x*half*shape,y*half,-near))}
    }
    const a=look(cues.circle[0]),c=mouth.clone().project(lens),size=high?.27:.225*Math.min(1,shape/1.6)
    // Round, but a hand's round: it starts at the top right, gets a little too
    // wide and runs past its own beginning.
    const points=Array.from({length:44},(_,i)=>{
      const k=i/43,q=.75+k*6.95,r=size*(1+.10*Math.sin(q*1.5+.6)+.09*k)*(high?1:1),wide=high?1.08/shape*shape:1/shape
      const p=a.on(c.x+Math.cos(q)*r*(high?1:wide*1.16),c.y+Math.sin(q)*r*(high?shape:1)*.92)
      return [p.x,p.y,p.z] as const
    })
    const broad=(half:number)=>half*(high?.030*shape*1.15:.0165)
    ring=line(kit,{points,width:broad(a.half),unrest:1,seed:7})
    const b=look(cues.stroke),m=new T.Vector3(...whirl.at).project(lens),ex=6.2/(b.half/near*lens.position.distanceTo(new T.Vector3(...whirl.at))*shape),ey=high?.27:.60
    ;(u.struck.value as T.Matrix4).multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
    const from=[Math.max(-.94,m.x-.92*ex),m.y-ey] as const,to=[Math.min(.95,m.x+.92*ex),m.y+ey] as const
    ;(u.cut.value as T.Vector4).set(...from,...to);u.shape.value=shape
    const way=Array.from({length:9},(_,i)=>{const k=i/8,p=b.on(from[0]+(to[0]-from[0])*k,from[1]+(to[1]-from[1])*k+.035*Math.sin(Math.PI*k));return [p.x,p.y,p.z] as const})
    strike=line(kit,{points:way,width:broad(b.half)*1.35,unrest:.6,seed:19})
    for(const x of [ring,strike]){x.root.traverse(o=>o.layers.set(o.userData.over?3:1));group.add(x.root)}
  }
  const spot=new T.Vector3()
  const tips={circle:(k:number)=>ring!.at(ring!.length*k),strike:(k:number)=>strike!.at(strike!.length*k),note:(k:number)=>spot.copy(said.end(k))}
  function update(f:Frame){
    const {t}=f,now=reel(t),v=view(f)
    said.update(f)
    if(!ring||Math.abs(f.w/f.h-shape)>.004)pencil(f)
    const gone=ease(18.9,19.9,t)
    ring!.set(t<cues.circle[0]?0:ring!.length*(f.low?1:drawn(t)),ring!.length*gone,0,1)
    ring!.root.visible=t>cues.circle[0]&&t<19.95
    strike!.set(t<cues.stroke?0:strike!.length*(f.low?1:sat((t-cues.stroke)/stroke.time)),strike!.length*ease(19.3,20.3,t),0,1)
    strike!.root.visible=t>cues.stroke&&t<20.35
    screen.update(f,v,said.note&&t>cues.pointer&&t<20?tips:undefined)
    u.time.value=now
    u.focus.value=v.focus??10
    u.dusk.value=1-ease(0,3.2,t)
    u.glow.value=ease(-.75,.45,t)
    u.lit.value=now<film.hundred?0:ease(film.hundred,film.whirl+.3,now)*.96
    u.flying.value=ease(film.whirl+.5,film.whirl+3,now)
    // The sky keeps a little of its light all night, so that it is never black.
    u.night.value=(1-.45*ease(film.stroke+1,film.one,now)+.45*ease(film.thousands,film.whirl+.5,now))*(1-ease(film.green-.4,film.green+1.8,now))
    u.warm.value=.4*u.flying.value
    cityPower.value=1-ease(film.green-.4,film.green+2,now)
    // The lights leave the words alone, as long as there are any.
    const calm=(.55*ease(film.thousands-.2,film.whirl-.3,now)+.45*ease(film.whirl+1.4,film.whirl+2.2,now))*(1-ease(34.4,35.1,t));(u.calm.value as T.Vector2).set(calm,isTall(f)?calm:0)
    // They go out over the water of the next station, and by themselves.
    u.power.value=1
    const last=1-ease(cues.end,cues.end+1.6,t)
    for(const m of [lamps,lines])if(m){(m.material as T.ShaderMaterial).uniforms.fade.value=last}
    goldPower.value=.55+.45*ease(film.model+.6,film.model+2,now)
    if(model){model.mesh.visible=now>film.model&&now<film.broken+1.2;model.dust.visible=now>film.stroke&&now<film.broken+2}
    if(lines)lines.visible=now>film.into&&now<film.broken||now>film.whirl
    for(const m of parts)if(t>=cues.end&&m!==lamps&&m!==lines)m.visible=false
    if(t<cues.end)for(const m of [parts[0],parts[1]])if(m)m.visible=true
  }
  const station:Station={group,prepare,view,update,early:1.6,late:1.6,
    hall:()=>0,
    stills:[[0,1.7],[3.2,8.45],[cues.pause,16.4],[cues.stroke,18.8],[19.6,20.3],[cues.one,21.9],[cues.ten,23.16],[cues.hundred,23.98],[cues.thousands,24.82],[25.2,25.9],[cues.faster[0],29.4],[cues.film,33],[cues.green,38.1]],
    says:[[.4,'Evening over the city of the opening. The windows come on.'],
      [3.2,moment(19,30)+'. First version, rebuilt: the lights fly into a model from Blender.'],
      [cues.pause,'Ryan stops the film and circles the place where the lights go in.'],
      [cues.note[0],'Ryan’s note, '+moment(19,43)+': You did a 3D model and had the lights go into it, instead of making the swirl with the lights.'],
      [cues.stroke,'The model is struck through and falls apart.'],
      [cues.one,'1 window. Only the city’s own lights.'],[24.8,'10,000 windows.'],[cues.faster[0],'Ryan’s note, '+moment(19,52)+': Perfect. Maybe make the swirl a little faster?'],[cues.film,'In the film, 4 minutes later: '+moment(19,56)+'.']],
    dispose(){
      said.dispose();ring?.dispose();strike?.dispose();screen.dispose()
      for(const m of parts){m.geometry.dispose();(m.material as T.Material).dispose()}
      map?.dispose()
      group.clear()
    }}
  return station
}
