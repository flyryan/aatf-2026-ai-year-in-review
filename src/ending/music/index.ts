import * as T from 'three'
import type {Frame,Make,Station,Step} from '../station.ts'
import {arrival,stage,view} from './view.ts'
import {type Layout,S,cues,gone,layout,noseAt,pace,passed,pitch,rail,sets,speed,summit,tailAt,track,travel} from './place.ts'
import {assign,grains,strokes} from './grains.ts'
import {beads} from './beads.ts'
import {Game,rate} from './game.ts'
import {coaches,isDrum,isLow,notes} from './notes.ts'
import {poleGap,strings} from './strings.ts'
import {paintings,poles,steam,world} from './world.ts'
import {ease,mix} from '../swirl/moves.ts'
import {words} from '../swirl/words.ts'
import {moment} from '../world/moment.ts'
import {arriving,hits} from './arrive.ts'
import {type Line,line} from '../world/line.ts'
import {address} from '../../overture/stream.ts'
import {upright} from '../shape.ts'

const load=(path:string)=>{const im=new Image();im.src=address(path);return im.decode().then(()=>im)}
const sat=(x:number)=>Math.max(0,Math.min(1,x))
export const make:Make=kit=>{
  // Everything stands on a stage of its own, which has its place in the space that
  // `music` shares with the next two stations.
  const root=new T.Group(),group=new T.Group();root.add(group)
  const {first,second,third}=cues
  // Near enough that the floor of the hall hides none of it
  const said=words(kit,group,arrival,6,[
    {wide:'July’s first score, synthesized',tall:['July’s first score,','synthesized'],at:[-.90,-.84,.036],atTall:[-.86,-.86,.052],from:first+.3,until:second-.05,soft:.2,bright:1.15},
    {wide:'Recorded instruments, eight minutes later',tall:['Recorded instruments,','eight minutes later'],at:[-.90,-.84,.036],atTall:[-.86,-.86,.052],from:second+.5,until:third-.02,soft:.3},
    {wide:'In the film',tall:'In the film',at:[-.90,-.745,.036],atTall:[-.86,-.77,.052],from:third+.6,until:third+6,soft:.5,bright:1.15},
    {wide:'Recorded instruments, from July to the end',tall:['Recorded instruments,','from July to the end'],at:[-.90,-.84,.036],atTall:[-.86,-.84,.052],from:third+1.6,until:third+6,soft:.5,bright:1.15},
    // What the note is about
    {wide:'About July’s first score',tall:'About July’s first score',at:[-.60,-.68,.036],atTall:[-.84,-.655,.048],from:2.3,until:cues.unfold+.3,seen:first-1,soft:.3}
  ],[{text:'The music is very MIDI-like. The drums sound like a video game.',
    rows:['The music is very MIDI-like.','The drums sound like a video game.'],rowsTall:['The music is very','MIDI-like.','The drums sound','like a video game.'],
    at:[-.62,-.26,.112],atTall:[-.86,-.27,.105],from:.1,done:first-1.6,gone:cues.unfold+.05,over:cues.unfold+.5,seen:first-1},
    // What the third one had to become
    {text:'It should feel like driving forward to an epic future.',
    rows:['It should feel like driving forward to an epic future.'],rowsTall:['It should feel like','driving forward to','an epic future.'],
    at:[-.88,-.045,.088],atTall:[-.86,.655,.105],from:second+1.3,done:second+3,gone:third-.35,over:third-.03}],[
    {at:[-.875,.155,.034],atTall:[-.84,.755,.045],text:()=>moment(18,14*60+40),show:t=>sat((t-second-1.2)/.3)*sat((third-.05-t)/.25)},
    {at:[-.60,.03,.036],atTall:[-.84,-.15,.048],seen:first-1,text:()=>moment(18,12*60+51),show:t=>sat((t-.1)/.4)*sat((cues.unfold+.3-t)/.3)},
    {at:[.90,-.84,.036],atTall:[.86,.885,.048],align:'right',text:t=>moment(18,12*60+(t<second?51:59)),show:t=>sat((t-first-.3)/.2)*sat((second+1.2-t)/.3)}
  ],[
    // The town behind it is all fine lines.
    {at:[-.05,0],half:[1.05,.30],atTall:[0,.66],halfTall:[1.3,.26],deep:.8,show:t=>ease(second+.9,second+1.5,t)*(1-ease(third-.3,third-.02,t))}
  ])
  const u:Record<string,T.IUniform>={time:{value:0},cols:{value:125},rows:{value:80},middle:{value:1.75},nose:{value:4.7},travel:{value:0},
    drumA:{value:0},drumB:{value:0},pixels:{value:null},show:{value:0},final:{value:0},power:{value:1},sun:{value:0},rise:{value:0},down:{value:0},gone:{value:0},leave:{value:1},haste:{value:1},away:{value:-70},spread:{value:5.6},row:{value:new Float32Array(50)},start:{value:0},dusk:{value:1},zoom:{value:1}}
  const add=<M extends T.Mesh>(m:M)=>{m.layers.set(1);group.add(m);return m}
  // The red lamp of the last coach draws the line.
  const lamp=rail+62*S,start=-40
  const trace=line(kit,{points:[start,-30,-21,-12,-4,4,12].map((x,i)=>[x,lamp-(i%2?.012:0),track+.1] as const),width:.05,unrest:.5,seed:23})
  group.add(trace.root)
  // The red line comes over the floor from the station before and becomes the note
  // under the strings. Its tail runs into the first letter.
  let red:Line|undefined
  const lead=()=>{
    if(red){group.remove(red.root);red.dispose()}
    const to=said.end(0),[x,y,z]=[to.x,to.y,to.z]
    const on=(k:number)=>mix(1.4,z,k),turn=shape<.85?.24:.5
    red=line(kit,{points:[[0,.012,1.4],[-.3,.012,on(.24)],[x*.4,.012,on(.48)],[x*.8-turn*.8,.02,on(.71)],[x-turn,y*.35,on(.88)],[x-turn*.5,y*.86,on(.97)],[x,y,z]],width:.020,seed:31});group.add(red.root)
  }
  let came:ReturnType<typeof arriving>|undefined
  let list:number[][]|undefined,l:Layout|undefined,game:Game|undefined,screen:T.DataTexture|undefined,last=-9999,shape=0
  let dots:T.Mesh|undefined,wires:ReturnType<typeof strings>|undefined,bars:T.Mesh|undefined,scene:ReturnType<typeof world>|undefined,puffs:T.Mesh|undefined
  const lamps:T.Mesh[]=[],sent:T.Texture[]=[]
  const art=Promise.all([load('june/engine.webp'),load('june/coach.webp'),load('july/waterfront.webp'),load('ending/music/skyline.webp'),strokes()])
  let pictures:Awaited<typeof art>|undefined,missing:unknown
  art.then(a=>{pictures=a},e=>{missing=e??Error('The pictures of the train are missing')})
  const drums=notes.filter(isDrum),tunes=notes.filter(n=>!isDrum(n)&&n.version===3)
  const family=tunes.map(n=>coaches.findIndex(r=>r.test(n.part)))
  function arrange(f:Pick<Frame,'w'|'h'>){for(const _ of arranging(f));}
  function* arranging(f:Pick<Frame,'w'|'h'>):Generator<Step>{
    const next=layout(f),size=f.w/f.h
    if(size===shape||!list||!dots)return
    shape=size
    if(next.cols!==l?.cols){
      l=next;game=new Game(l);last=-9999;yield 'work'
      const {stroke,kind}=assign(list,l),g=dots.geometry
      ;(g.getAttribute('stroke') as T.BufferAttribute).set(stroke);(g.getAttribute('kind') as T.BufferAttribute).set(kind)
      g.getAttribute('stroke').needsUpdate=g.getAttribute('kind').needsUpdate=true
      screen?.dispose()
      screen=new T.DataTexture(game.data,l.cols,l.rows,T.RGBAFormat);screen.needsUpdate=true
      u.pixels.value=screen;u.cols.value=l.cols;u.rows.value=l.rows;u.middle.value=l.middle;yield 'work'
    }
    // The game fills the picture, whatever its shape.
    const v=arrival({t:cues.first,w:f.w,h:f.h}),seen=Math.tan(v.fov*Math.PI/360)*(v.position[2]-track)*2*size
    // The ten notes stand in the picture from one side to the other.
    const w=arrival({t:hits[hits.length-1].t,w:f.w,h:f.h});u.spread.value=Math.min(5.9,.80*Math.tan(w.fov*Math.PI/360)*(w.position[2]-track)*size)
    u.zoom.value=Math.max(1,seen/(l.cols*pitch*.985),seen/size/(l.rows*pitch*.985))
  }
  function* prepare():Generator<Step>{
    while(!pictures){if(missing)throw missing;yield 'wait'}
    const [engine,coach,town,sky,s]=pictures
    list=s
    scene=world(u,yield* paintings(kit,sent,engine,coach,town,sky));group.add(scene.group);yield 'work'
    puffs=add(steam(u));bars=add(poles(u,poleGap));yield 'work'
    wires=strings(u);add(wires.mesh);lamps.push(add(beads(u,true)),add(beads(u,false)));yield 'work'
    dots=add(grains(u));yield 'work'
    came=arriving(u);group.add(came.strings,came.heads);yield 'work'
    const {width:w,height:h}=kit.renderer.domElement
    yield* arranging({w,h});yield* said.making({w,h})
    said.place({t:0,lasts:0,time:0,w,h,phone:upright(w,h),low:false});yield 'work';lead();yield 'work'
  }
  function update(f:Frame){
    const {t}=f
    arrange(f);if(said.update(f)||!red)lead();group.position.set(...stage(t))
    if(l){u.nose.value=noseAt(l,t);u.gone.value=passed(l,t)-passed(l,cues.third);u.haste.value=Math.max(0,1-(noseAt(l,t+.01)-noseAt(l,t-.01))/.02/pace)}
    u.time.value=t;u.travel.value=travel(t);u.start.value=cues.first*speed*S
    // Drums, from the parts: how hard and how long ago
    let a=0,b=0
    for(const n of drums)if(n.version>1&&n.t<=t+1e-4&&t-n.t<.6){
      const ring=Math.exp(-(t-n.t)*7)*n.level
      if(isLow(n))a=Math.max(a,ring);else b=Math.max(b,ring)
    }
    u.drumA.value=a;u.drumB.value=b
    const row=u.row.value as Float32Array;row.fill(0)
    tunes.forEach((n,i)=>{
      const k=family[i],since=t-n.t
      if(k<0||since<0||since>n.hold+1.2)return
      const e=since<n.hold?1:Math.exp(-(since-n.hold)*3.4),w=k*10+Math.max(0,Math.min(9,Math.round(((n.midi-48)%24+24)%24/23*9)))
      row[w]=Math.max(row[w],e*(.55+.45*n.level)*(.75+.5*Math.exp(-since*6)))
      // Its neighbours catch some of it.
      for(const j of [w-1,w+1])if(Math.floor(j/10)===k)row[j]=Math.max(row[j],e*.38)
    })
    if(game&&screen&&t<cues.drawn+.3&&t>cues.unfold-.1){
      const n=Math.floor((t-cues.first)*rate+1e-4)
      if(n!==last){game.draw(n);screen.needsUpdate=true;last=n}
    }
    const third=t>=cues.third
    u.final.value=third?1:0
    u.show.value=ease(cues.second,cues.drawn,t)
    // Up to the highest note the evening glows more and more. Then the sun sets.
    const down=ease(sets.from,sets.to,t)
    u.rise.value=third?.12+.88*ease(cues.third+.3,summit+.2,t):0
    u.down.value=down;u.sun.value=u.rise.value*(1-.86*down)
    u.leave.value=1-ease(gone.from,gone.to,t)
    // What stands on the bridge is behind us when the evening goes over into the next.
    u.dusk.value=1-ease(gone.from-.3,gone.from+.5,t)
    u.power.value=third?1+1.5*Math.exp(-(t-cues.third)*7)+(t>summit?.45*Math.exp(-(t-summit)*2.6):0):0
    const light=u.dusk.value>0
    if(scene){scene.group.visible=third&&t<cues.end;for(const m of scene.group.children)m.visible=light||(scene.evening as T.Object3D[]).includes(m)}
    if(puffs)puffs.visible=third&&light
    if(bars)bars.visible=t>cues.second&&light
    if(wires){wires.mesh.visible=t>cues.second+.2&&light;wires.update(t)}
    lamps[0]&&(lamps[0].visible=third&&light);lamps[1]&&(lamps[1].visible=t>cues.second&&light)
    const at=l?tailAt(l,t)-start:0
    trace.set(Math.max(0,Math.min(trace.length,at)),0,0,1);trace.root.visible=third&&at>0&&light
    const snowing=t<cues.unfold+.6
    if(came)came.strings.visible=came.heads.visible=snowing
    if(red){
      const far=ease(-1.7,.12,t)*red.length;red.set(far,red.length*ease(1.3,2.8,t),0,1);red.root.visible=t>-1.7&&t<2.8
      if(t>-1.7&&t<.12)kit.lights.spark(group.localToWorld(red.at(far)),[1.4,.16,.06],.55)
    }
    if(dots)dots.visible=t<cues.end&&!(t>cues.third+2.4&&t<summit-.15)
  }
  const station:Station={group:root,prepare,view,update,
    hall:f=>1-ease(cues.unfold-.9,cues.unfold+.1,f.t),early:4,late:0,
    stills:[[-1.6,3.25],[first,first+1.02],[second,second+4.5],[third,third+1.55],[third+1.6,summit+1.5],[cues.thin,27.2]],
    says:[[.4,'It snows in the hall, and the flakes become notes on five strings. December 18, 12:51 PM. A note about July’s first score: “The music is very MIDI-like. The drums sound like a video game.”'],[cues.first,'July’s first score, synthesized.'],
      [cues.second,'Recorded instruments, eight minutes later. December 18, 12:59 PM.'],[second+1.3,'Ryan’s note, December 18, 2:40 PM: It should feel like driving forward to an epic future.'],[cues.third,'In the film. Recorded instruments, from July to the end.']],
    dispose(){
      said.dispose();trace.dispose();red?.dispose()
      group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(o.material as T.Material).dispose()}})
      scene?.dispose();screen?.dispose()
      for(const t of sent)t.dispose()
      group.clear();root.clear()
    }}
  return station
}
