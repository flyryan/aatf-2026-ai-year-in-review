import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {createServer} from 'vite'

// The last 56 seconds of the story, without a browser.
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
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())
const {cues,brightness,flashes,lamp}=await load('/src/ending/landing/times.ts')

test('everything one hears in the landing falls on the beat of the score',async()=>{
  const {beat,landing}=await load('/src/ending/timing.ts')
  assert.equal(cues.end,landing)
  const seen=cues.scoot.filter(h=>h.start<34||h.start>36)
  const heard=[...cues.wood,...cues.paper,...cues.dots,...cues.flashes.map(f=>f.at),...seen.flatMap(h=>[h.start,h.end]),cues.lampOff,cues.lampOn,cues.keys,cues.digit.start,cues.digit.lands]
  for(const t of heard)assert(Math.abs(t/beat-Math.round(t/beat))<1e-6,t+' s')
})

test('the pencil never jumps, taps on the wood and turns in circles where each dot grows',async()=>{
  const {hand}=await load('/src/ending/landing/hand.ts'),{dots,dotSize}=await load('/src/ending/landing/page.ts'),{lying}=await load('/src/ending/landing/hand.ts')
  for(const phone of [false,true]){
    let before=hand(cues.wood[0],phone)
    for(let t=cues.wood[0];t<cues.laid[1]-.001;t+=1/240){
      const at=hand(t,phone),far=Math.hypot(at.tip[0]-before.tip[0],at.tip[1]-before.tip[1])
      assert(far<9&&Math.abs(at.lift-before.lift)<.06&&Math.abs(at.tilt-before.tilt)<.06,'at '+t.toFixed(3)+': '+far.toFixed(2))
      before=at
    }
    for(const t of [...cues.wood,...cues.paper])assert(hand(t,phone).lift<.03,'touches at '+t)
    // Inside of its own dot all the time, around its middle more than twice.
    cues.circles.forEach(([from,to],i)=>{
      const [x,y]=dots(phone)[i];let turned=0,last
      for(let t=from+.02;t<to;t+=1/240){
        const {tip,lift}=hand(t,phone),dx=tip[0]-x,dy=tip[1]-y,r=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
        assert(r<dotSize(phone)&&lift<.03,'on the paper at '+t.toFixed(2))
        if(last!==undefined&&r>.6)turned+=Math.abs(Math.atan2(Math.sin(a-last),Math.cos(a-last)));last=a
      }
      assert(turned>2*2*Math.PI,'dot '+i+' is drawn in circles, '+(turned/Math.PI/2).toFixed(1))
    })
    const {x,y}=lying(phone),end=hand(cues.laid[1]-.001,phone).tip
    assert(Math.hypot(end[0]-x,end[1]-y)<40,'it is laid down where it lies')
  }
})

test('the word stands still for two seconds, below the print and above the dots',async()=>{
  const {pressed,dots,dotSize}=await load('/src/ending/landing/page.ts'),willow=flashes.find(f=>f.hold)
  assert(cues.word.fading-cues.word.clear>=2-1e-9)
  const light=[];for(let t=cues.word.clear;t<cues.word.fading;t+=.02)light.push(brightness(willow,t))
  assert(Math.min(...light)>.75*Math.max(...light))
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
      if(p.send){assert.equal(drawn.slot,p.slot);held=drawn}
      // What stands on the tube is never as much as one picture off.
      assert(Math.abs(held.slot/rate-Math.min(t,resting/rate))<.95/rate)
      if(p.send&&p.draw!==undefined)both++;n++
      // The last picture is due at 3.2 s. Two frames later all is done.
      if(t>3.2+2/hz&&(p.draw!==undefined||p.send))late++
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

test('the last picture has the whole dot inside every frame, with room for its line',async()=>{
  const {last}=await load('/src/ending/landing/macro.ts')
  for(const [w,h] of [[1920,1080],[2560,1080],[1844,1383],[590,1280],[1383,1844]]){
    const {x,y,r,to,thick}=last(w,h)
    assert(x-r>0&&to+thick<w&&y-r>0&&y+r<h,w+'x'+h)
  }
})

test('he gets from place to place on his stool, and only in the hops one sees or hears',async()=>{
  const {seat,hops,places,pose,stand}=await load('/src/ending/landing/seat.ts')
  assert.equal(hops.length,8);assert.deepEqual([hops[1].to,hops[3].to,hops[5].to,hops[7].to],[places.page,places.window,places.page,places.keyboard])
  let before=seat(0),was='here'
  for(let t=0;t<cues.end;t+=1/240){
    const s=seat(t),hop=hops.some(h=>t>=h.start-1e-6&&t<=h.end+1/240)
    assert(Math.abs(s.X-before.X)<.006,'no jump at '+t.toFixed(2))
    if(!hop)assert(s.X===before.X&&s.lift===0,'the stool stands at '+t.toFixed(2))
    // One drawing follows another while the stool stands on the floor, or as it takes off.
    if(pose(t)!==was){assert(s.lift<1&&(was!=='here'&&pose(t)!=='here'||s.X===places.keyboard),was+' to '+pose(t)+' at '+t.toFixed(2));was=pose(t)}
    before=s
  }
  // Nearer means lower and larger.
  const near=stand(places.window),far=stand(places.keyboard);assert(near.s>far.s&&near.y>far.y&&near.x<far.x)
})

test('one shadow of one window: where light falls depends on nothing that changes',async()=>{
  const {falls}=await load('/src/ending/landing/long.ts')
  assert(!/uniform|\btime\b|burst|shine/.test(falls))
  const {towards}=await load('/src/ending/landing/rake.ts'),{placement}=await load('/src/ending/landing/room.ts')
  for(const [phone,a] of [[false,16/9],[false,21/9],[true,.46]]){const [x,y]=towards(placement(phone,a));assert(Math.abs(Math.hypot(x,y)-1)<1e-9&&y<0,'from the window')}
})

test('light comes with the bang, rises at once, falls slowly, and never flickers',()=>{
  for(const f of flashes){
    const most=Math.max(...Array.from({length:240},(_,i)=>brightness(f,f.at+i/120)))
    assert.equal(brightness(f,f.at-1e-6),0);assert(brightness(f,f.at)>.4*most);assert(brightness(f,f.at+.07)>.9*most);assert(brightness(f,f.at+.6)>.3*most)
  }
  // Clear changes of brightness in any one second, from the first bang to the lamp.
  const all=t=>lamp(t)*1.2+flashes.reduce((s,f)=>s+brightness(f,t),0),turns=[]
  let low=all(23),high=low,up=false
  for(let t=23;t<47;t+=1/60){
    const v=all(t);if(v>high)high=v;if(v<low)low=v
    if(!up&&v>low+.2){up=true;high=v;turns.push(t)}else if(up&&v<high-.2){up=false;low=v;turns.push(t)}
  }
  for(const t of turns)assert(turns.filter(u=>u>=t&&u<t+1).length<=3,'at '+t.toFixed(1))
})

test('a screen reader hears the landing in order, each line while its picture is on',async()=>{
  const {says}=await load('/src/ending/landing/times.ts'),lasts=cues.end
  says.forEach(([t,line],i)=>{
    assert.ok(t>=0&&t<lasts-3&&(!i||t>says[i-1][0]+3),line)
    assert.ok(!/[!]| — /.test(line),line)
  })
  // Dots, lamp and word are named once they are there.
  const at=word=>says.find(([,line])=>line.includes(word))[0]
  assert.ok(at('three dots')>=cues.dots[0]);assert.ok(Math.abs(at('switches the lamp off')-cues.lampOff)<1);assert.ok(Math.abs(at('switches the lamp on')-cues.lampOn)<2.1)
  assert.ok(at('“faster.”')>=flashes.find(f=>f.seen).at&&at('“faster.”')<cues.word.clear)
})
test('without motion the landing keeps every part of its story',async()=>{
  const {stills}=await load('/src/ending/landing/index.ts')
  assert.equal(stills[0][0],0);assert.equal(stills.at(-1)[1],cues.end)
  stills.forEach(([from,shows],i)=>{
    const next=stills[i+1]?.[0]??cues.end
    assert(from<next||next===cues.end);assert(shows>=from&&shows<=next+1e-9,'picture '+i)
  })
  const shown=(a,b)=>assert(stills.some(([,t])=>t>=a&&t<=b),a+' to '+b)
  shown(cues.scoot[1].end,cues.room.overhead);shown(cues.dots[2]+.2,cues.lampOff);shown(cues.lampOff+.5,28);shown(cues.word.clear,cues.word.fading);shown(cues.looksUp+.5,cues.lampOn);shown(cues.digit.lands,cues.page.leave)
})

test('every picture of the landing is used, and every used picture is there',async()=>{
  const {files}=await load('/src/ending/landing/index.ts'),of='ending/landing/'
  const wanted=new Set(Object.values(files).filter(f=>f.startsWith(of)).map(f=>f.slice(of.length)))
  assert.deepEqual(readdirSync('public/'+of).sort(),[...wanted].sort())
})
