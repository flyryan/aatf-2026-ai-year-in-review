import test from 'node:test'
import assert from 'node:assert/strict'
import {at,tap,command,deep,drawn,fur,hands,inner,minutes,more,quiet,swung,wished,wrote} from '../src/ending/snow/times.ts'
import {strikes,enter} from '../src/may/timing.ts'
import {position} from '../src/may/keyboard.ts'
import {Space,wide,tall,limb,pose,capsHigh,ground as plane} from '../src/ending/snow/space.ts'
import {hallFlake,ground,reach,few,touch} from '../src/ending/snow/fall.ts'
import {readFileSync} from 'node:fs'
import {hits} from '../src/ending/music/arrive.ts'
import {cues,layout,noseAt,passed} from '../src/ending/music/place.ts'
import {lasts} from '../src/ending/timing.ts'
import {moment} from '../src/ending/world/moment.ts'
import {count,passes,place,track} from '../src/ending/snow/prints.ts'
import {Sheets,lying,shot} from '../src/ending/snow/layers.ts'
import study from '../src/ending/snow/study.json' with {type:'json'}

const near=(a,b,most,what)=>assert.ok(Math.abs(a-b)<=most,`${what}: ${a} is not ${b}`)

test('the first note can be read before the line goes on',()=>{
  assert.equal(wrote(at.note),0);assert.equal(wrote(at.noted),1)
  let last=0,pace=0
  for(let t=at.note+.02;t<at.noted;t+=.02){const w=wrote(t);assert(w-last>=pace-1e-9,'slower at '+t);pace=w-last;last=w}
  assert(at.line-at.noted>=1,'it stands for a second, alone')
})
// More would be seen as a dip in the light, less turns a part of the picture light and
// dark more than five times a second (measured on the video).
test('paper and gold are calm only while the camera swings past them',()=>{
  for(const [from,to] of [[0,5.2],[7.1,10.9]])for(let t=from;t<=to;t+=.1)near(swung(t),0,1e-9,'walk, '+t)
  for(const [from,to] of [[5.6,6.4],[11.4,12.4]])for(let t=from;t<=to;t+=.05)near(swung(t),1,1e-9,'swing, '+t)
  for(let t=13.1;t<=32;t+=.1)assert.equal(swung(t),0,'bones, '+t)
})
test('the light calms and returns without a jump, and never goes out',()=>{
  for(const phone of [false,true])for(let t=0;t<32;t+=1/60){
    const now=quiet(t,phone),next=quiet(t+1/60,phone)
    assert.ok(Math.abs(next-now)<.08,'jump at '+t.toFixed(2));assert.ok(1-.62*now>.25,'dark at '+t.toFixed(2))
    if(!phone&&(t<5.2||t>13.1))assert.equal(now,0,'wide, '+t.toFixed(2))
  }
})
// The score of the ending puts a note under every key, a fifth of a second apart.
test('the hands of light and the finished hands both type on the beat',()=>{
  assert.equal(strikes.length,command.length)
  strikes.forEach((strike,i)=>{
    near(drawn(at.type+i*tap),strike,1e-6,'light, key '+i)
    near(hands(at.play+i*tap),strike,1e-6,'fur, key '+i)
  })
  near(hands(at.enter),enter,1e-6,'Enter')
})
test('hands move forward through each pass and rest while the fur grows',()=>{
  for(const [from,to] of [[at.bones,19.2],[19.3,40]])for(let t=from;t<to;t+=1/120)assert.ok(hands(t+1/120)>=hands(t)-1e-9,'back at '+t)
  for(let t=19.25;t<21.5;t+=.1)assert.equal(hands(t),hands(19.25))
  // The film's clock starts again there. Nobody should see it in the paws.
  for(const hand of ['left','right']){
    const a=position(hands(19.219),hand),b=position(hands(19.225),hand)
    for(const k in a.fingers)near(Math.hypot(a.fingers[k].x-b.fingers[k].x,a.fingers[k].y-b.fingers[k].y),0,.8,hand+' '+k)
  }
})
test('the clock runs from his second note to the finished shot',()=>{
  // The first note has its own time, 7:29 PM. An hour later comes the second.
  assert.equal(Math.floor(minutes(0)),89);assert.equal(Math.floor(minutes(at.circled)),89)
  assert.equal(Math.floor(minutes(at.enter)),119);assert.equal(Math.floor(minutes(at.end)),119)
  for(let t=0;t<at.end;t+=.05)assert.ok(minutes(t+.05)>=minutes(t))
})
test('the scene waits two bars for his second note, without a jolt, and is on the beat again after it',()=>{
  near(at.end+more,lasts.snow,1e-9,'the end');near(more/3.2,2,1e-9,'bars')
  for(let t=-1.6;t<=2.4;t+=.1)near(inner(t),t,1e-9,'before')
  for(let t=3.4+more;t<=lasts.snow+3.4;t+=.1)near(inner(t),t-more,1e-9,'after')
  let pace=1;for(let t=2;t<10.5;t+=1/60){const now=(inner(t+1/60)-inner(t))*60;assert.ok(now>0&&now<=1+1e-9,'pace at '+t);assert.ok(Math.abs(now-pace)<.09,'jolt at '+t);pace=now}
  // One note goes before the other comes, and the second stands long enough: twelve words.
  assert.ok(wished.gone<wished.over&&Math.abs(wished.over-wished.from)<.06&&wished.from<wished.done)
  let gone=wished.done;while(inner(gone)<4.6)gone+=1/60
  assert.ok(gone-wished.from>=1.5+12/2.5,'it stands '+(gone-wished.from).toFixed(2)+' s')
  assert.ok(inner(wished.done)<at.line,'the line leaves its last word only when it is written')
})
// Bones and painting share one rig. Seen from the painter's place, each joint
// lies where the drawn paw has it.
test('every bone falls on the painted paw',()=>{
  for(const window of [wide,tall]){
    const s=new Space(window)
    for(const hand of ['left','right'])for(let t=.3;t<8;t+=.13){
      const l=pose(s,t,hand,limb()),p=position(t,hand)
      const [x,y]=s.look(l.wrist);near(x,p.joints.wrist[0],.01,hand+' wrist');near(y,p.joints.wrist[1],.01,hand+' wrist')
      ;['outside','middle','index','thumb'].forEach((name,i)=>{
        const [u,v]=s.look(l.digits[i].tip);near(u,p.fingers[name].x,.01,name);near(v,p.fingers[name].y-1,.01,name)
      })
    }
  }
})
// He is whole at every moment: first as a drawing, then in fur. No arm ends in
// the air, and nothing of the room is there before him.
test('the drawing stands before the fur, and the fur comes before the desk',()=>{
  assert.ok(at.type<at.draw&&at.drawn<at.paint&&at.furred<at.painted&&at.painted<at.play)
  for(const window of [wide,tall]){
    const s=new Space(window),l=pose(s,hands(at.paint+.1),'left',limb()),way=[l.digits[0].tip,l.digits[0].knuckle,l.wrist,l.elbow,l.shoulder].map(v=>s.look(v))
    let from=0;for(let i=1;i<way.length;i++)from+=Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1])
    assert.equal(fur(at.paint-.01,from),0)
    for(let t=at.paint;t<at.furred;t+=.02)assert.ok(fur(t+.02,from)>fur(t,from),'back at '+t)
    assert.ok(fur(at.furred-.01,from)>from+deep+60,'he is covered before the wave ends')
    const skin={of:[0,0,1,1]},list=shot({live:{skins:{near:skin,far:skin,head:skin,caps:skin,screen:skin}}},window===tall)
    for(const o of list)if(!o.as)assert.ok(fur(o.comes,from)>from,'a sheet of the room comes before him')
    // Seen from the side, his parts may not drift apart.
    const him=list.filter(o=>o.as==='fur'||o.as==='gold').map(o=>o.far);assert.ok(Math.max(...him)-Math.min(...him)<.01)
  }
})
// The painted keys come where the lines were. A sheet that slides in out of the depth
// showed a second keyboard beside the first.
test('the painted keyboard lies on the lines until they are gone, and never cuts the monitor',()=>{
  const skin={of:[0,0,1,1]},far=(u,v)=>1/(plane[0]*u+plane[1]*(v+capsHigh)+plane[2])
  for(const window of [wide,tall]){
    const s=new Space(window),list=shot({live:{skins:{near:skin,far:skin,head:skin,caps:skin,screen:skin}}},window===tall),keys=list.filter(o=>o.desk),monitor=list.find(o=>o.order===22)
    assert.equal(keys.length,2)
    for(const [u,v] of [[280,450],[520,455],[640,366],[740,420],[400,540]])assert.ok(s.over(u,v,capsHigh).distanceTo(s.at(u,v,far(u,v)))<1e-6)
    // The lines are gone at 21.15. Until then no key is an inch beside its own.
    for(let t=keys[0].comes;t<21.15;t+=.01)for(const [u,v] of [[280,450],[640,366],[400,540]])assert.ok(s.at(u,v,1+(far(u,v)-1)*lying(t)).distanceTo(s.over(u,v,capsHigh))<.03,'at '+t)
    // Its far corner, against the monitor that is still coming.
    for(let t=monitor.comes;t<24;t+=.01){const x=Math.min(1,(t-monitor.comes)/1.15);assert.ok(monitor.far+1.05*(1-x)**3.2>1+(far(640,366)-1)*lying(t),'they cross at '+t)}
    assert.equal(lying(22.55),0)
  }
})
// Between prints the way is drawn wider. At a print it goes through the marks.
test('the monitor comes through the wall unseen and shows itself in front of it, case and screen as one',()=>{
  const skins=new Proxy({},{get:()=>({of:[0,0,1,1],code:'',uniforms:{}})}),kit={lights:{uniforms:{}},air:{}}
  for(const phone of [false,true]){
    const list=shot({live:{skins}},phone),all=new Sheets(kit,new Space(phone?tall:wide),list,64),own=list.map(o=>all.group.children.find(m=>m.renderOrder===o.order).material.uniforms)
    const [wall,...pair]=[0,1,2].map(i=>own[i]),old=[0,0]
    for(let t=20;t<23;t+=1/60){
      all.set({t,fur:0,from:300,pencil:0,closed:0,show:true})
      const now=pair.map(u=>u.far.value<wall.far.value?u.grown.value:0)
      assert.equal(now[0],now[1],'only one of them at '+t.toFixed(2))
      now.forEach((k,i)=>{assert.ok(k>=old[i]&&k-old[i]<.08,(phone?'upright':'wide')+', it steps from '+old[i].toFixed(2)+' to '+k.toFixed(2)+' at '+t.toFixed(2));old[i]=k})
    }
    assert.deepEqual(old,[1,1]);all.dispose()
  }
})
test('the gold strands pass through every point marked on every print',()=>{
  const [l,t,w,h]=study.crop
  for(let i=0;i<count;i++)study.marks[(study.prints[i]-study.first)/study.step].forEach(([x,y],j)=>{
    const k=track(j,study.prints[i]);near(k.x,(x-l)/w-.5,1e-4,'x');near(k.y,.5-(y-t)/h,1e-4,'y')
    const u=i/(count-1),a=place(j,u,0),b=place(j,u+1e-9,0);assert.ok(a.distanceTo(b)<1e-5)
  })
  assert.ok(passes(count-1)<=at.last+1e-9)
})
test('the snow falls all the way to the strings, and no flake sinks through the floor',()=>{
  const all=Array.from({length:few},(_,i)=>hallFlake(i)),late=all.filter(f=>touch(f).t>at.end-1&&touch(f).t<at.end+2.6)
  assert.ok(late.length>100);assert.ok(late.some(f=>touch(f).z<-28),'it snows down there too')
  for(const f of all.slice(0,900)){const e=reach(f.air);near(f.p[1]+f.v[1]*e-f.fall*(f.air-e),ground,1e-4,'floor')}
})
// In `music` the large flakes come down on five strings and are notes there.
test('ten flakes become the ten notes that the score plays',()=>{
  const score=JSON.parse(readFileSync(new URL('../art/ending/score/flakes.json',import.meta.url)))
  assert.equal(hits.length,score.length)
  hits.forEach((h,i)=>{
    near(h.t+lasts.snow,score[i].t,1e-9,'time');if(i)assert.ok(h.u>hits[i-1].u&&h.t>hits[i-1].t,'from left to right')
    // Lines and spaces of a treble staff: E4 on the lowest line, F5 on the highest.
    const letter=[0,0,1,1,2,3,3,4,4,5,5,6][score[i].midi%12],octave=Math.floor(score[i].midi/12)-1
    assert.equal(h.place,(octave-4)*7+letter-2);assert.ok(Math.abs(h.string*2-h.place)<=1,'it touches its string')
  })
  assert.ok(hits.at(-1).t+.55<cues.unfold,'the last one is a note before the game begins')
})
// Ryan's wish of December 24: the date stands beside every time.
test('every clock has its date, and it is the right evening',()=>{
  for(let t=0;t<at.end;t+=.25)assert.match(moment(17,19*60+Math.floor(minutes(t))),/^December 17, [78]:\d\d PM$/)
  for(const id of ['snow','music']){
    const code=readFileSync(new URL('../src/ending/'+id+'/index.ts',import.meta.url),'utf8')
    for(const m of code.matchAll(/\d{1,2}:\d\d [AP]M/g))assert.match(code.slice(Math.max(0,m.index-13),m.index),/December 1[78], $/,id+': '+m[0])
  }
})

// The head is drawn once for each look and turned by the graphics card. Its turn
// has to be the one of the film's own drawing.
class Path{points=[];constructor(d){if(typeof d==='string'){const n=d.match(/-?[\d.]+/g).map(Number);for(let i=0;i+1<n.length;i+=2)this.points.push([n[i],n[i+1]])}}}
for(const n of ['closePath','ellipse','addPath','arc','rect'])Path.prototype[n]=()=>{}
for(const n of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo'])Path.prototype[n]=function(...a){this.points.push(a.slice(-2))}
test('his head turns as in the film',async()=>{
  globalThis.Path2D??=Path
  // The sheet his half-drawn eye is painted on.
  globalThis.document??={createElement:()=>({getContext(){return new Proxy({canvas:this},{get:(o,k)=>o[k]??(()=>({addColorStop(){}}))})}})}
  const [{nod},{watch}]=await Promise.all([import('../src/ending/snow/live.ts'),import('../src/may/typingFace.ts')])
  const on=([a,b,c,d,e,f],[x,y])=>[a*x+c*y+e,b*x+d*y+f]
  for(let t=0;t<11;t+=.07){
    // The first turn after the scarf's clip is the head's.
    const seen=[];let m=[1,0,0,1,0,0]
    const pen=new Proxy({globalAlpha:1,canvas:{},
      save(){},restore(){},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),
      translate(x,y){if(seen.length<3){m=[m[0],m[1],m[2],m[3],...on(m,[x,y])];seen.push(m)}},
      rotate(r){if(seen.length<3){const [a,b,c,d,e,f]=m,p=Math.cos(r),q=Math.sin(r);m=[a*p+c*q,b*p+d*q,c*p-a*q,d*p-b*q,e,f];seen.push(m)}}
    },{get:(o,k)=>k in o?o[k]:()=>String(k).startsWith('create')?{addColorStop(){}}:undefined})
    watch(pen,t,{width:2048,height:2600},{width:2048,height:1152},0)
    assert.equal(seen.length,3)
    for(const p of [[620,250],[769,336],[850,100]]){const back=on(nod(t).at,on(m,p));near(back[0],p[0],1e-6,'x at '+t);near(back[1],p[1],1e-6,'y at '+t)}
  }
})
// It once stood still in the picture while the ground ran backwards under it.
test('the train goes forward in the picture as long as it is seen, and the camera never back',()=>{
  for(const [w,h] of [[1920,1080],[1080,1920],[1440,1080]]){
    const l=layout({w,h}),dt=1/60
    for(let t=cues.unfold+dt;t<cues.end;t+=dt){
      // The cut to the painting begins a new picture.
      if(t<cues.third&&t+dt>=cues.third)continue
      const at=w+'x'+h+' at '+t.toFixed(2)
      assert.ok(noseAt(l,t+dt)-noseAt(l,t)>=.1*dt,'it stands or falls back, '+at)
      assert.ok(passed(l,t+dt)-passed(l,t)>=-1e-6,'the camera goes back, '+at)
    }
  }
})
// A canvas that remembers where something was drawn on it, until it is wiped away.
function paper(){
  const el={width:300,height:150,marks:[]},kept=[];let m=[1,0,0,1,0,0]
  const on=([x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]
  const by=([a,b,c,d,e,f])=>{m=[m[0]*a+m[2]*b,m[1]*a+m[3]*b,m[0]*c+m[2]*d,m[1]*c+m[3]*d,...on([e,f])]}
  const mark=points=>{for(const p of points){const [x,y]=on(p);if(x>=0&&y>=0&&x<el.width&&y<el.height)el.marks.push([x,y])}}
  const pen=new Proxy({canvas:el,globalAlpha:1,
    save(){kept.push(m)},restore(){m=kept.pop()??m},setTransform(...a){m=a},getTransform(){const [a,b,c,d,e,f]=m;return {a,b,c,d,e,f}},transform(...a){by(a)},
    translate(x,y){by([1,0,0,1,x,y])},scale(x,y){by([x,0,0,y,0,0])},rotate(r){by([Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0])},
    fill(p){mark(p.points)},stroke(p){mark(p.points)},
    clearRect(x,y,w,h){const [a,b]=on([x,y]),[c,d]=on([x+w,y+h]);el.marks=el.marks.filter(([u,v])=>u<a||v<b||u>=c||v>=d)},
    drawImage(from,sx,sy,sw,sh,x,y,w,h){mark((from.marks??[]).filter(([u,v])=>u>=sx&&v>=sy&&u<sx+sw&&v<sy+sh).map(([u,v])=>[x+(u-sx)*w/sw,y+(v-sy)*h/sh]))},
    measureText:s=>({width:s.length*24})
  },{get:(o,k)=>k in o?o[k]:()=>String(k).startsWith('create')?{addColorStop(){}}:undefined})
  el.getContext=()=>pen
  return el
}
// They were lost once: drawn on the sheet, and wiped off before the card took it.
test('both of the first paws are in the picture under every key they strike',async()=>{
  const old=[globalThis.Path2D,globalThis.document]
  globalThis.Path2D=Path;globalThis.document={createElement:paper,fonts:{load:async()=>[]}}
  try{
    const [{First,left,right,moving,X,Y,begin,again},{Texture}]=await Promise.all([import('../src/ending/snow/first.ts'),import('three')])
    // What the card is given at the moment when it puts the picture together
    let given=[],version=-1
    const render=scene=>{for(const {material:{uniforms:u}} of scene.children)if(u.map?.value.image?.marks){given=[...u.map.value.image.marks];version=u.map.value.version}}
    const nothing=()=>null,kit={renderer:{getRenderTarget:nothing,setRenderTarget:nothing,setClearColor:nothing,clear:nothing,render,compile:nothing,capabilities:{getMaxAnisotropy:nothing},info:{programs:[]}},
      *texture(){return new Texture()},*send(){return new Texture()},picture:async()=>({width:1300,height:731})}
    const making=First.make(kit);let step=making.next()
    while(!step.done){await new Promise(go=>setTimeout(go,1));step=making.next()}
    const first=step.value,k=.92
    first.frame(.1);assert.equal(given.length,0,'they are there before they come')
    let last=version
    for(let round=0;round<2;round++)for(const [name,keys] of Object.entries({left,right}))for(const [i,x,y] of keys){
      const t=begin+round*again+(i===13?14:i)*tap;if(t>6.3)continue
      first.frame(t)
      const at=[(X(x)-moving[0])*k,(Y(y)-moving[1])*k],n=given.filter(([u,v])=>Math.hypot(u-at[0],v-at[1])<60).length
      assert.ok(n>=40,`${name} paw on key ${i} at ${t.toFixed(2)}: ${n} strokes in the picture`)
      assert.ok(version>last,'the card keeps an older sheet at '+t.toFixed(2));last=version
    }
    first.dispose()
  }finally{[globalThis.Path2D,globalThis.document]=old}
})
