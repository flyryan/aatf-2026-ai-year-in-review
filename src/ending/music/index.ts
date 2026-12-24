import * as T from 'three'
import type {Frame,Make,Station,Step} from '../station.ts'
import {arrival} from './view.ts'
import {type Layout,S,cues,layout,leaves,onto,pitch,rail,speed,summit,tailAt,track,travel} from './place.ts'
import {assign,grains,strokes} from './grains.ts'
import {beads} from './beads.ts'
import {Game,rate} from './game.ts'
import {coaches,isDrum,isLow,notes} from './notes.ts'
import {poleGap,strings} from './strings.ts'
import {paintings,poles,steam,world} from './world.ts'
import {ease} from '../swirl/moves.ts'
import {words} from '../swirl/words.ts'
import {line} from '../world/line.ts'
import {address} from '../../overture/stream.ts'

const load=(path:string)=>{const im=new Image();im.src=address(path);return im.decode().then(()=>im)}
const sat=(x:number)=>Math.max(0,Math.min(1,x))
export const make:Make=kit=>{
  const group=new T.Group()
  const {first,second,third}=cues,soon=first<4
  const said=words(kit,group,arrival,8.4,[
    {wide:'July’s first score, synthesized',tall:['July’s first score,','synthesized'],at:[-.90,-.84,.036],atTall:[-.86,-.86,.052],from:first+.3,until:second-.05,soft:.2,bright:1.15},
    {wide:'Recorded instruments, eight minutes later',tall:['Recorded instruments,','eight minutes later'],at:[-.90,-.84,.036],atTall:[-.86,-.86,.052],from:second+.5,until:third-.02,soft:.3},
    {wide:'In the film',tall:'In the film',at:[-.90,-.84,.036],atTall:[-.86,-.84,.052],from:third+.6,until:third+5,soft:.5,bright:1.15}
  ],{text:'The music is very MIDI-like. The drums sound like a video game.',
    rows:['The music is very MIDI-like.','The drums sound like a video game.'],rowsTall:['The music is very','MIDI-like.','The drums sound','like a video game.'],
    at:[-.62,-.26,.112],atTall:[-.86,-.27,.105],from:soon?.05:.25,done:first-(soon?1.3:1.6),gone:cues.unfold+.05,over:cues.unfold+.5,seen:first-1},[
    {at:[-.60,.03,.036],atTall:[-.84,-.15,.048],seen:first-1,text:()=>'12:51 PM',show:t=>sat(t/.4)*sat((cues.unfold+.3-t)/.3)},
    {at:[.90,-.84,.036],atTall:[.86,.885,.048],align:'right',text:t=>t<second?'12:51 PM':'12:59 PM',show:t=>sat((t-first-.3)/.2)*(t<third?1:0)}
  ])
  const u:Record<string,T.IUniform>={time:{value:0},cols:{value:125},rows:{value:80},middle:{value:1.75},nose:{value:4.7},travel:{value:0},
    drumA:{value:0},drumB:{value:0},pixels:{value:null},show:{value:0},final:{value:0},power:{value:1},sun:{value:0},row:{value:new Float32Array(50)},start:{value:0},dusk:{value:1},zoom:{value:1}}
  const add=<M extends T.Mesh>(m:M)=>{m.layers.set(1);group.add(m);return m}
  // The red lamp of the last coach draws the line on to the next station.
  const lamp=rail+62*S+onto.by,start=-24
  const trace=line(kit,{points:[start,-18,-12,-6,0,5,leaves.at].map((x,i)=>[x,lamp-(i%2?.012:0),track+.1] as const),width:.05,unrest:.5,seed:23})
  group.add(trace.root)
  let list:number[][]|undefined,l:Layout|undefined,game:Game|undefined,screen:T.DataTexture|undefined,last=-9999,shape=0
  let dots:T.Mesh|undefined,wires:ReturnType<typeof strings>|undefined,bars:T.Mesh|undefined,scene:ReturnType<typeof world>|undefined,puffs:T.Mesh|undefined
  const lamps:T.Mesh[]=[],sent:T.Texture[]=[]
  const art=Promise.all([load('june/engine.webp'),load('june/coach.webp'),load('july/waterfront.webp'),strokes()])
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
      u.pixels.value=screen;u.cols.value=l.cols;u.rows.value=l.rows;u.middle.value=l.middle;u.nose.value=l.nose;yield 'work'
    }
    // The game fills the picture, whatever its shape.
    const v=arrival({t:cues.first,lasts:28.8,time:0,w:f.w,h:f.h,phone:l.up>0,low:false}),seen=Math.tan(v.fov*Math.PI/360)*(v.position[2]-track)*2*size
    u.zoom.value=Math.max(1,seen/(l.cols*pitch*.985),seen/size/(l.rows*pitch*.985))
  }
  function* prepare():Generator<Step>{
    while(!pictures){if(missing)throw missing;yield 'wait'}
    const [engine,coach,town,s]=pictures
    list=s
    scene=world(u,yield* paintings(kit,sent,engine,coach,town));group.add(scene.group);yield 'work'
    puffs=add(steam(u));bars=add(poles(u,poleGap));yield 'work'
    wires=strings(u);add(wires.mesh);lamps.push(add(beads(u,true)),add(beads(u,false)));yield 'work'
    dots=add(grains(u));yield 'work'
    const {width:w,height:h}=kit.renderer.domElement
    yield* arranging({w,h});yield* said.making({w,h})
  }
  function update(f:Frame){
    const {t}=f
    arrange(f);said.update(f)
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
    u.sun.value=third?.12+.88*ease(cues.third+.3,summit+.2,t):0
    // The evening goes with the train.
    // With the last note. The hall comes back from 27.2 on, and finds it dark.
    u.dusk.value=1-ease(cues.thin-.5,cues.thin+.6,t)
    u.power.value=third?1+1.5*Math.exp(-(t-cues.third)*7)+(t>summit?.45*Math.exp(-(t-summit)*2.6):0):0
    const light=u.dusk.value>0
    if(scene){scene.group.visible=third&&t<cues.end+.6;for(const m of scene.evening)m.visible=light}
    if(puffs)puffs.visible=third&&light
    if(bars)bars.visible=t>cues.second&&light
    if(wires){wires.mesh.visible=t>cues.second+.2&&light;wires.update(t)}
    lamps[0]&&(lamps[0].visible=third&&light);lamps[1]&&(lamps[1].visible=t>cues.second&&light)
    const at=l?tailAt(l,t)-start:0
    trace.set(Math.max(0,Math.min(trace.length,at)),trace.length*ease(leaves.lamp+.1,cues.end+.9,t),0,1);trace.root.visible=third&&at>0&&t<cues.end+1
    if(dots)dots.visible=t>=0&&t<cues.end+1&&!(t>cues.third+2.4&&t<summit-.15)
  }
  const station:Station={group,prepare,view:arrival,update,// Its floor and windows are there again, faintly, before the train is gone.
    hall:f=>.25*ease(cues.thin+.3,cues.thin+.9,f.t)+.75*ease(cues.thin+.8,cues.end-.2,f.t),early:0,late:1.6,red:{leave:[leaves.at,lamp,track+.1],from:leaves.lamp},
    stills:[[0,first-.9],[first,first+1.02],[second,second+1.95],[third,third+1.55],[third+1.6,summit+1.5],[cues.thin,27.3]],
    says:[[.4,'Ryan’s note, 12:51 PM: The music is very MIDI-like. The drums sound like a video game.'],[cues.first,'July’s first score, synthesized.'],
      [cues.second,'Recorded instruments, eight minutes later.'],[cues.third,'In the film.']],
    dispose(){
      said.dispose();trace.dispose()
      group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(o.material as T.Material).dispose()}})
      scene?.dispose();screen?.dispose()
      for(const t of sent)t.dispose()
      group.clear()
    }}
  return station
}
