import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {createServer} from 'vite'

// The last 53 seconds of the story and the morning after, without a browser.
globalThis.Path2D??=class{moveTo(){}lineTo(){}closePath(){}quadraticCurveTo(){}bezierCurveTo(){}ellipse(){}arc(){}rect(){}addPath(){}}
globalThis.DOMMatrix??=class M{
  constructor([a,b,c,d,e,f]=[1,0,0,1,0,0]){Object.assign(this,{a,b,c,d,e,f})}
  multiply(n){const m=this;return new M([m.a*n.a+m.c*n.b,m.b*n.a+m.d*n.b,m.a*n.c+m.c*n.d,m.b*n.c+m.d*n.d,m.a*n.e+m.c*n.f+m.e,m.b*n.e+m.d*n.f+m.f])}
  translate(x,y){return this.multiply(new M([1,0,0,1,x,y]))}
  scale(x,y=x){return this.multiply(new M([x,0,0,y,0,0]))}
  rotate(g){const a=g*Math.PI/180;return this.multiply(new M([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]))}
  inverse(){const {a,b,c,d,e,f}=this,k=a*d-b*c;return new M([d/k,-b/k,-c/k,a/k,(c*f-d*e)/k,(b*e-a*f)/k])}
  transformPoint({x,y}){return {x:this.a*x+this.c*y+this.e,y:this.b*x+this.d*y+this.f}}
}
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())
const {cues,brightness,flashes,lamp}=await load('/src/ending/landing/times.ts')

test('everything one hears in the landing falls on the beat of the score',async()=>{
  const {beat,landing}=await load('/src/ending/timing.ts')
  assert.equal(cues.end,landing)
  const heard=[...cues.wood,...cues.paper,...cues.dots,cues.lampOff,cues.lampOn,cues.digit.start,cues.digit.lands,cues.line]
  for(const t of heard)assert(Math.abs(t/beat-Math.round(t/beat))<1e-6,t+' s')
})

test('the pencil never jumps, taps on the wood and sets each dot where it stays',async()=>{
  const {hand}=await load('/src/ending/landing/hand.ts'),{dots}=await load('/src/ending/landing/page.ts')
  for(const phone of [false,true]){
    let before=hand(cues.wood[0],phone)
    for(let t=cues.wood[0];t<cues.dots[2]+1.1;t+=1/240){
      const at=hand(t,phone),far=Math.hypot(at.tip[0]-before.tip[0],at.tip[1]-before.tip[1])
      assert(far<9&&Math.abs(at.lift-before.lift)<.06&&Math.abs(at.tilt-before.tilt)<.03&&Math.abs(at.turn-before.turn)<.06,'at '+t.toFixed(3)+': '+far.toFixed(2))
      before=at
    }
    for(const t of [...cues.wood,...cues.paper])assert(hand(t,phone).lift<.03,'touches at '+t)
    cues.dots.forEach((t,i)=>assert.deepEqual(hand(t+.2,phone).tip,dots(phone)[i]))
  }
})

test('the word stands still for two seconds, below the print and above the dots',async()=>{
  const {pressed,dots,dotSize}=await load('/src/ending/landing/page.ts'),willow=flashes.find(f=>f.hold)
  assert(willow.at+.3+willow.hold-cues.word.clear>=2)
  const light=[];for(let t=cues.word.clear;t<30.6;t+=.02)light.push(brightness(willow,t))
  assert(Math.min(...light)>.8*Math.max(...light))
  assert.equal(lamp(cues.word.clear)<1e-6,true)
  for(const [phone,foot] of [[false,234],[true,313]]){
    const {y,size}=pressed(phone)
    // Air on both sides, or the page looks cramped where it matters most.
    assert(y-.71*size>foot+.12*size,'clear of the print')
    for(const d of dots(phone))assert(d[1]-dotSize(phone)>y+.15*size,'clear of the dots')
  }
})

test('one shader takes the glass back to the flat picture that the film bends',async()=>{
  const {bent}=await load('/src/ending/landing/bend.ts'),{onGlass}=await load('/src/previously/tube.ts')
  const body=/vec2 flat_\(vec2 p\)\{([\s\S]*?)\n\}/.exec(bent)[1].replaceAll('float ','let ')
  const flat=new Function('p','bow','vec2',body)
  for(const bow of [0,.4,1])for(let x=278;x<=520;x+=11)for(let y=118;y<=322;y+=12){
    const [X,Y]=flat(onGlass(x,y,bow),bow,(a,b)=>[a,b])
    assert(Math.hypot(X-x,Y-y)<1e-9,x+', '+y)
  }
})

test('while the film plays, a frame draws the picture on the tube or sends it, and never both',async()=>{
  const {plan,rate,resting}=await load('/src/ending/landing/bend.ts')
  for(const [hz,uneven] of [[60,0],[60,.003],[120,.002],[24,0]]){
    let held,drawn,both=0,n=0,late=0
    for(let t=0,i=0;t<9;t=++i/hz+uneven*Math.sin(i*2.7)){
      const w=t<3?1844:922,h=t<3?1383:692,p=plan(t,w,h,held,drawn)
      if(p.draw!==undefined)drawn={slot:p.draw,w,h}
      if(p.send){assert.deepEqual(drawn,{slot:p.slot,w,h});held=drawn}
      // What stands on the tube is never as much as one picture off.
      assert(Math.abs(held.slot/rate-Math.min(t,resting/rate))<.95/rate)
      if(p.send&&p.draw!==undefined)both++;n++
      if(t>3.2&&(p.draw!==undefined||p.send))late++
    }
    // Only the first frame. And a picture that stands still costs nothing more.
    if(hz>=60)assert(both<=1,both+' of '+n+' at '+hz)
    assert.equal(late,0)
  }
})

test('the last scene goes on at its own pace, slows down and stands still on the tube',async()=>{
  const {second,rate,resting}=await load('/src/ending/landing/bend.ts')
  assert.equal(second(0),0)
  assert(Math.abs(second(1/60)*60-1)<.02)
  let pace=1
  for(let t=0;t<9;t+=1/60){
    const now=(second(t+1/60)-second(t))*60
    assert(now>=0&&now<=pace+1e-9);pace=now
  }
  assert.equal(second(resting/rate),second(9))
})

test('the last picture has the dot and its line inside every frame',async()=>{
  const {last,reach}=await load('/src/ending/landing/macro.ts')
  assert(Math.abs(reach(cues.end)-2.3)<1e-9);assert.equal(reach(cues.line),0)
  for(const [w,h] of [[1920,1080],[2560,1080],[1844,1383],[590,1280],[1383,1844]]){
    const {x,y,r,to,thick}=last(w,h)
    assert(x-r>0&&to+thick<w&&y-r>0&&y+r<h,w+'x'+h)
  }
})

test('a screen reader hears the landing in order, each line while its picture is on',async()=>{
  const {says}=await load('/src/ending/landing/times.ts'),lasts=cues.end
  says.forEach(([t,line],i)=>{
    assert.ok(t>=0&&t<lasts-3&&(!i||t>says[i-1][0]+3),line)
    assert.ok(!/[!]| — /.test(line),line)
  })
  // The dots are named once they are there, the lamp once it has changed.
  const at=word=>says.find(([,line])=>line.includes(word))[0]
  assert.ok(at('three red dots')>=cues.dots[0]);assert.ok(Math.abs(at('lamp goes out')-cues.lampOff)<1);assert.ok(Math.abs(at('on again')-cues.lampOn)<1)
})
test('without motion the landing keeps every part of its story',async()=>{
  const {stills}=await load('/src/ending/landing/index.ts')
  assert.equal(stills[0][0],0);assert.equal(stills.at(-1)[1],cues.end)
  stills.forEach(([from,shows],i)=>{
    const next=stills[i+1]?.[0]??cues.end
    assert(from<next||next===cues.end);assert(shows>=from&&shows<=next+1e-9,'picture '+i)
  })
  const shown=(a,b)=>assert(stills.some(([,t])=>t>=a&&t<=b),a+' to '+b)
  shown(cues.dots[2]+.2,cues.lampOff);shown(cues.word.clear,cues.word.fading);shown(cues.looksUp+.5,cues.lampOn);shown(cues.digit.lands,cues.page.leave)
})

test('the morning comes back to itself after every round, and its camera always knows where to look',async()=>{
  const {make,free}=await load('/src/ending/dawn/index.ts'),{default:dawn}=await load('/art/ending/landing/dawn.json')
  const read=u=>{const v=u.value;return typeof v==='number'?[v]:Array.isArray(v)?v.flatMap(x=>x.toArray()):v?.toArray?.()??[]}
  for(const [w,h] of [[1280,720],[1844,1383],[590,1280],[1383,1844]]){
    const station=make({}),{uniforms}=station.group.children[0].material
    const at=(t,low=false)=>{station.update({t,w,h,low,phone:w<h,lasts:12.8,time:t});return Object.entries(uniforms).map(([k,u])=>[k,read(u)])}
    // The last glow of the sunrise is out by then.
    for(let t=dawn.still+6;t<dawn.still+dawn.round;t+=.37){
      const a=at(t),b=at(t+dawn.round)
      a.forEach(([k,v],i)=>v.forEach((x,j)=>assert(Math.abs(x-b[i][1][j])<1e-6,k+' at '+t)))
    }
    assert.deepEqual(at(dawn.still+3,true).filter(([k])=>['breath','nod','tail','ear'].includes(k)).map(([,[v]])=>Math.abs(v)),[0,0,0,0])
    for(let t=-1.6;t<30;t+=.1){const v=station.view({t,w,h});assert([...v.position,...v.target,v.fov].every(Number.isFinite))}
    const places=free(w,h)
    assert(places.length>0)
    for(const p of places)assert(p.x>=0&&p.y>=0&&p.x+p.width<=1&&p.y+p.height<=1)
    station.dispose()
  }
})

test('every picture of the landing is used, and every used picture is there',async()=>{
  const {files}=await load('/src/ending/landing/index.ts'),of='ending/landing/'
  const wanted=new Set([...Object.values(files).filter(f=>f.startsWith(of)).map(f=>f.slice(of.length)),...['wide','tall','phone'].flatMap(k=>['dawn-'+k+'.webp','dawn-'+k+'-blue.webp'])])
  assert.deepEqual(readdirSync('public/'+of).sort(),[...wanted].sort())
})
