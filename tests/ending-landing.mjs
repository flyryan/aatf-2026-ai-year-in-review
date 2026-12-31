import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {createServer} from 'vite'
import sharp from 'sharp'
import {browser,Canvas,acted,forever,stop} from './lib/graphics.mjs'

// The last 49.6 seconds of the story, without a browser.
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
const {cues,brightness,flashes,lamp,together}=await load('/src/ending/landing/times.ts')

test('everything one hears in the landing falls on the beat of the score',async()=>{
  const {beat,landing}=await load('/src/ending/timing.ts')
  assert.equal(cues.end,landing)
  const heard=[...cues.wood,...cues.dots,...cues.flashes.map(f=>f.at),cues.scoot[0].start,cues.scoot[0].end,cues.press.touches,cues.keys,cues.digit.start,cues.digit.lands]
  for(const t of heard)assert(Math.abs(t/beat-Math.round(t/beat))<1e-6,t+' s')
  // The lever goes with the finger, and then the lamp goes out.
  assert(cues.lampOff-cues.press.touches>0&&cues.lampOff-cues.press.touches<.1)
})

test('something new happens all the time: no pause is longer than the word needs to be read',()=>{
  const {leaf,paws,flashes:f}=cues,on=[0,...cues.wood,cues.looksOver,...cues.scoot.flatMap(s=>[s.start,s.sits]),cues.room.leave,cues.room.overhead,paws.right[0],leaf.takes,leaf.lift,leaf.settle,paws.left[0],...cues.paper,...cues.lifts,...cues.circles.flatMap(([a,b])=>[a,b]),...cues.laid,...cues.rise,cues.looksRound,...cues.reach,cues.lampOff,...f.flatMap(x=>[x.whistle,x.at-.95,x.at]),...cues.swish,...cues.sink,cues.word.clear,cues.word.fading,cues.word.gone,cues.close,cues.looksUp,cues.wags,cues.back,cues.turned,cues.keys,cues.keys+.45,cues.digit.start,cues.digit.lands,cues.nod,cues.looksDown,cues.page.leave,cues.page.over,cues.page.dot].sort((a,b)=>a-b)
  // Three times one only looks: at the room as it opens, at the word, and at the big one.
  // A camera on its way, a stool or a leaf is something to see.
  const moves=[[cues.room.leave,cues.room.overhead],cues.rise,cues.sink,[cues.page.leave,cues.page.over],[cues.leaf.lift,cues.leaf.settle],...cues.scoot.map(s=>[s.start,s.sits])],goes=(a,b)=>moves.some(([f,t])=>a>=f-1e-9&&b<=t+1e-9)
  const long=on.slice(1).map((t,i)=>[on[i],t]).filter(([a,b])=>b-a>1.2+1e-9&&!goes(a,b))
  for(const [a,b] of long)assert(a<2.4||a>=cues.word.clear&&b<=cues.word.gone||a>=33.6&&b<=37.2||a>=cues.page.leave,'nothing between '+a+' and '+b)
})

test('no paw is in the picture while the camera goes from the room to the page or back',async()=>{
  const {hand,other}=await load('/src/ending/landing/hand.ts')
  const moves=[[cues.room.leave,cues.room.overhead],cues.rise,cues.sink,[cues.page.leave,cues.page.over]]
  for(const phone of [false,true])for(const [from,to] of moves)for(let t=from-.05;t<=to+.05;t+=1/120)assert(!hand(t,phone)&&!other(t,phone),'a paw at '+t.toFixed(2))
})

// From above, in every shape of screen: where a point of the page is, and where an arm
// that starts there with this turn leaves the picture at the bottom.
const shapes=[[1600,900],[1440,1080],[1944,900],[1080,1920],[1080,2340]]
const leaves=(paper,h,[x,y],turn)=>{
  const a=paper.transformPoint({x,y}),b=paper.transformPoint({x:x+Math.cos(turn),y:y+Math.sin(turn)})
  return {at:a,x:a.x+(h-a.y)*(b.x-a.x)/(b.y-a.y),down:b.y>a.y}
}
test('he sits in front of the pad: both arms come from below, the left paw writes and the right one turns the leaf and holds the pad',async()=>{
  const {hand,other,rests}=await load('/src/ending/landing/hand.ts'),{rightRuns}=await load('/src/ending/landing/arms.ts'),{pageAt,size}=await load('/src/ending/landing/page.ts'),{hangs}=await load('/src/ending/landing/index.ts')
  assert.equal(cues.paws.writes,'left')
  for(const [w,h] of shapes){
    const phone=w/h<1.01,[W]=size(phone)
    for(let t=cues.paws.right[0]+.01;t<cues.paws.left[1];t+=1/60){
      const {paper}=hangs(t,w,h),a=other(t,phone,pageAt(paper,w,h)),b=hand(t,phone),said=w+'x'+h+' at '+t.toFixed(2)
      for(const [side,at,turn] of [['right',a?.at,a&&rightRuns(t,phone)],['left',b?.at,b?.angle]]){
        if(!at)continue
        const v=leaves(paper,h,at,turn);if(v.at.y>h)continue
        assert(v.down&&v.x<w*1.005,said+': the '+side+' arm leaves at '+(v.x/w).toFixed(2))
        if(v.at.x>0)assert(v.x>-.12*w,said+': the '+side+' arm leaves at '+(v.x/w).toFixed(2))
      }
      // Never crossed: the left one stays left of the right one, wherever both are.
      if(a&&b)assert(b.at[0]<a.at[0],said)
    }
  }
  for(const phone of [false,true]){
    const [comes,gone]=cues.paws.left,resting=t=>{const p=other(t,phone),q=rests(phone);return p.name==='rest'&&p.z<1e-6&&Math.hypot(p.at[0]-q[0],p.at[1]-q[1])<1e-6}
    assert(hand(comes+.02,phone).held!=='free'&&hand(gone-.02,phone).held==='free','it brings the pencil and leaves it there')
    // While the right one holds the pad the left one writes; never does one paw do both.
    assert(resting(cues.paws.holds[0]+.05)&&!other(cues.paws.right[1]+.01,phone));for(const at of cues.dots)assert(hand(at+.1,phone).held==='write'&&resting(at+.1))
  }
})

test('the leaf never moves without the paw: he carries it by its edge until it stands, and takes it down with the open paw on its back',async()=>{
  const {above3,held,on,turned}=await load('/src/ending/landing/leaf.ts'),{other}=await load('/src/ending/landing/hand.ts'),{size}=await load('/src/ending/landing/page.ts')
  const {takes,lift,upright,settle,smooths}=cues.leaf
  assert(takes>=cues.room.overhead+1.2,'one can read it first');assert(settle<cues.paper[0]&&smooths[0]>=settle-1e-9)
  for(const phone of [false,true]){
    const [W,H]=size(phone),[x,y]=held(phone),eye=[W/2,H/2],rows=Array.from({length:23},(_,i)=>i/22*H)
    for(let t=takes-.4;t<=lift+1e-9;t+=.01)assert(rows.every(r=>turned(t,r,phone)===0),'it lies still until fingers have it')
    let before
    for(let t=takes;t<settle+.3;t+=1/240){
      const paw=other(t,phone,eye);assert(paw,'the paw is there at '+t.toFixed(3))
      if(t>lift&&t<settle){
        // It touches the paper, and the paper is exactly there.
        const [s,row]=paw.on,[X,Y]=above3(on(t,s,row,phone),eye,phone);assert(Math.hypot(paw.at[0]-X,paw.at[1]-Y)<1e-6,'on it at '+t.toFixed(3))
        if(t<upright)assert(s===x&&row===y&&(paw.thumb||t>upright-.16),'by the edge, the thumb before it, at '+t.toFixed(3))
        // Over the fold no part of the paw is under the paper: all of it lies on top.
        else assert(!paw.thumb&&s>0&&s<=x&&(t<upright+.1||s<.8*W),'on its back at '+t.toFixed(3))
      }else if(t>=settle)assert(rows.every(r=>turned(t,r,phone)===1)&&!paw.thumb)
      if(before)assert(Math.hypot(paw.at[0]-before[0],paw.at[1]-before[1])<(phone?11:18),'no jump at '+t.toFixed(3)+': '+Math.hypot(paw.at[0]-before[0],paw.at[1]-before[1]).toFixed(1))
      before=paw.at
    }
    const stands=t=>on(t,x,y,phone)[0]
    assert(stands(upright-.06)>0&&stands(upright+.06)<0,'it stands over the fold as he lets the thumb out')
    // No sheet of paper gets longer.
    for(let t=lift;t<settle;t+=.02)for(const r of [0,y,H]){let l=0,a=on(t,0,r,phone);for(let i=1;i<=60;i++){const b=on(t,i/60*W,r,phone);l+=Math.hypot(b[0]-a[0],b[2]-a[2]);a=b}assert(Math.abs(l-W)<W*.002,'as long as it is')}
  }
})

test('the pencil never jumps and turns in circles where each dot grows',async()=>{
  const {hand,lying}=await load('/src/ending/landing/hand.ts'),{dots,dotSize}=await load('/src/ending/landing/page.ts')
  for(const phone of [false,true]){
    const starts=cues.paws.left[0]+.02;let before=hand(starts,phone)
    for(let t=starts;t<cues.laid[1]-.001;t+=1/240){
      const at=hand(t,phone),far=Math.hypot(at.tip[0]-before.tip[0],at.tip[1]-before.tip[1])
      // It turns in his fingers on the way to the leaf, and that is one movement too.
      assert(far<14&&Math.abs(at.lift-before.lift)<.06&&Math.abs(at.angle-before.angle)<.05&&Math.abs(at.pencil-before.pencil)<.08,'at '+t.toFixed(3)+': '+far.toFixed(2)+' '+at.lift.toFixed(3)+' '+before.lift.toFixed(3))
      before=at
    }
    for(const t of [...cues.paper,...cues.dots])assert(hand(t,phone).lift<.03,'touches at '+t)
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

test('the word stands still for two seconds: his own from last year, in its place, above the dots',async()=>{
  const {pressed,line,dots,dotSize}=await load('/src/ending/landing/page.ts'),willow=flashes.find(f=>f.hold)
  assert(cues.word.fading-cues.word.clear>=2-1e-9)
  const light=[];for(let t=cues.word.clear;t<cues.word.fading;t+=.02)light.push(brightness(willow,t))
  assert(Math.min(...light)>.75*Math.max(...light))
  assert.equal(lamp(cues.word.clear)<1e-6,true)
  for(const phone of [false,true]){
    assert.deepEqual(pressed(phone),line(phone))
    const {y}=pressed(phone);for(const d of dots(phone))assert(d[1]-dotSize(phone)>y,'the letters stand above the dots')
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

test('he gets from place to place on his stool, and never jumps',async()=>{
  const {seat,moves,places,stand,stool}=await load('/src/ending/landing/seat.ts'),{ways}=await load('/src/ending/landing/him.ts')
  assert.deepEqual([0,moves[0][1],moves[1][0],moves[1][1],moves[2][0],moves[2][1],cues.end].map(t=>seat(t).X),['keyboard','page','page','sill','sill','keyboard','keyboard'].map(p=>places[p]))
  let before=seat(0)
  for(let t=0;t<cues.end;t+=1/240){
    const s=seat(t),runs=moves.some(([a,b])=>t>=a&&t<=b+1/240)
    assert(Math.hypot(s.X-before.X,s.Y-before.Y)<.008,'no jump at '+t.toFixed(2))
    for(const k of ['squash','lean','tail','nod'])assert(Math.abs(s[k]-before[k])<.02,k+' at '+t.toFixed(2)+': '+(s[k]-before[k]).toFixed(3))
    if(!runs)assert(s.X===before.X&&s.Y===before.Y,'the stool stands at '+t.toFixed(2))
    before=s
  }
  // Nearer means lower and larger.
  const near=stand(places.page),far=stand(places.keyboard);assert(near.s>far.s&&near.y>far.y&&near.x<far.x)
  // His nets are noted from the middle of its cushion, 3 cm below the seat.
  // His pictures sit on that stool, both shapes, by the lamp and in the dark, and there is one for every moment.
  for(const [name,[a,b]] of Object.entries(ways)){
    const raw=gunzipSync(readFileSync('public/ending/landing/'+name+'.bin')),{streams}=JSON.parse(raw.subarray(4,4+raw.readUInt32LE(0)).toString())
    for(const shape of ['wide','tall']){
      const lights=streams.filter(s=>s.shape===shape)
      for(let t=a;t<b-1e-6;t+=1/60)assert(lights.some(s=>t>s.from-1e-3&&t<s.from+s.many.length/60),name+' '+shape+' at '+t.toFixed(2))
      for(const s of lights)s.seat.forEach(([x,y],i)=>{const at=stool(s.from+i/60,1920,1080,true),off=Math.hypot(at[0]-x,at[1]+.03*at[2]-y);assert(off<.6,name+' beside the stool at '+(s.from+i/60).toFixed(2)+': '+off.toFixed(2))})
    }
  }
})

test('one shadow of one window: where light falls depends on nothing that changes',async()=>{
  const {falls}=await load('/src/ending/landing/through.ts')
  assert(!/uniform|\btime\b|burst|shine/.test(falls))
  const {towards}=await load('/src/ending/landing/rake.ts')
  for(const phone of [false,true]){const [x,y]=towards(phone);assert(Math.abs(Math.hypot(x,y)-1)<1e-9&&x>0,'from the window')}
})

test('a shadow takes away what the lamp gives, and no more: nothing gets brighter as the lamp goes out',async()=>{
  const {stays}=await load('/src/ending/landing/cast.ts'),left=new Function('rest','lamp1','gets','max','return '+stays)
  for(let rest=.02;rest<=1;rest+=.02)for(let on=0;on<=1;on+=.1)for(let gets=0;gets<=1;gets+=.05){
    const lamp1=(1-rest)*on,open=rest+lamp1,seen=open*left(rest,lamp1,gets,Math.max)
    assert(seen>=rest-1e-9&&seen<=open+1e-9,'by night '+rest.toFixed(2)+', in the shadow '+seen.toFixed(3))
  }
})

test('by the lamp a burst arrives on the page as light and not as a cut',()=>{
  const {at}=flashes[0],seen=t=>Math.max(...together(t)),steps=Array.from({length:12},(_,i)=>seen(at+i/60)),most=Math.max(...steps)
  assert(at<cues.lampOff);assert.equal(seen(at-1/60),0);assert.equal(steps[0],0)
  const grows=steps.findIndex(v=>v>.95*most);assert(grows>=4&&grows<=6,grows+' pictures')
  for(let i=1;i<steps.length;i++)assert(steps[i]-steps[i-1]<.36*most,'picture '+i)
})
test('television and lamp stand before the desk: the light on them ends on their painted outline, and never within them',async()=>{
  const {before,long}=await load('/src/ending/landing/long.ts'),{first}=await load('/src/ending/landing/space.ts')
  // The desk's back edge in the painting. Over it nothing is taken for the desk anyway.
  const rad=first.heading,[S,K]=[Math.sin(rad),Math.cos(rad)],deep=(x,y)=>first.at[1]+first.f*first.at[2]/(y-first.y)*(K-(x-first.x)/first.f*S)
  for(const name of ['room','room-night']){
    const {data,info}=await sharp('public/ending/landing/'+name+'.webp').greyscale().raw().toBuffer({resolveWithObject:true}),k=info.width/long.w
    const at=(x,y)=>data[Math.round((y-long.y)*k)*info.width+Math.round((x-long.x)*k)]
    for(const [i,line] of before.entries()){
      assert(deep(...line[0])>0&&deep(...line.at(-1))>0,'it begins and ends over the edge');let all=0,ink=0
      line.slice(1).forEach(([x,y],j)=>{const [a,b]=line[j],n=Math.ceil(Math.hypot(x-a,y-b));for(let s=0;s<n;s++){const X=a+(x-a)*s/n,Y=b+(y-b)*s/n;if(deep(X,Y)<-.01){all++;if(at(X,Y)<30)ink++}}})
      assert(all>60&&ink/all>.95,`${name}, outline ${i}: ${ink} of ${all} on the ink`)
    }
  }
})
test('light comes with the bang, rises at once, falls slowly, and never flickers',()=>{
  for(const f of flashes){
    const most=Math.max(...Array.from({length:240},(_,i)=>brightness(f,f.at+i/120)))
    assert.equal(brightness(f,f.at-1e-6),0);assert(brightness(f,f.at)>.4*most);assert(brightness(f,f.at+.07)>.9*most);assert(brightness(f,f.at+.6)>.3*most)
  }
  // Clear changes of brightness in any one second, from the first bang to the lamp.
  const all=t=>lamp(t)*1.2+flashes.reduce((s,f)=>s+brightness(f,t),0),turns=[]
  let low=all(19),high=low,up=false
  for(let t=19;t<44;t+=1/60){
    const v=all(t);if(v>high)high=v;if(v<low)low=v
    if(!up&&v>low+.2){up=true;high=v;turns.push(t)}else if(up&&v<high-.2){up=false;low=v;turns.push(t)}
  }
  for(const t of turns)assert(turns.filter(u=>u>=t&&u<t+1).length<=3,'at '+t.toFixed(1))
})

test('the lower a light stands over the page, the more it shows of the word',async()=>{
  const {lights,towards}=await load('/src/ending/landing/rake.ts'),{arrow}=await load('/src/ending/landing/relief.ts')
  for(const phone of [false,true]){
    const {lamp,burst,sky,tube}=lights(phone)
    assert(burst[2]>tube[2]&&tube[2]>sky[2]&&sky[2]>lamp[2]);assert(lamp[2]<burst[2]/6,'the lamp hardly shows it')
    towards(phone).forEach((v,i)=>assert(Math.abs(v-burst[i])<1e-9))
    // One depth for all of them, .06 mm: more of it only by where a light stands.
    for(const l of [lamp,burst,sky,tube])assert(Math.abs(Math.hypot(...arrow(l,phone))/l[2]-(phone?.1297:.1527))<2e-4)
  }
})

test('on New Year’s Eve the monitor shows the front page of December 31, 2026, and the one before until that is out',async()=>{
  // The site shows the newest real edition: December 30 until December 31 is out. Then
  // art/ending/dawn/edition.mjs --eve brings that, as docs/releases.md says under "December 31".
  const {evening}=await load('/src/ending/landing/eve.ts')
  assert(['December 30, 2026','December 31, 2026'].includes(evening.date),'a stand-in: this must not go live')
})

test('the front page of New Year’s Eve has all its parts, and its cover is small',async()=>{
  const {evening}=await load('/src/ending/landing/eve.ts')
  assert.deepEqual(Object.keys(evening).sort(),['cover','date','headline','shows']);assert.equal(evening.shows,'edition')
  assert.match(evening.date,/^December \d{1,2}, 2026$/);assert.ok(evening.headline.trim().length>8)
  assert.equal(evening.cover,'ending/landing/eve.webp')
  const {format,width,height}=await sharp('public/'+evening.cover).metadata()
  assert.equal(format,'webp');assert(width<=1024&&width>height);assert(readFileSync('public/'+evening.cover).length<2e5)
})

test('he presses a key on a beat, and only then the page takes the place of the train and stays until the lamp goes off',async()=>{
  const {at,stands,roll,press}=await load('/src/ending/landing/eve.ts'),{gap}=await load('/src/ending/landing/bend.ts'),{asleep}=await load('/src/ending/landing/times.ts')
  assert(Math.abs(at/.4-Math.round(at/.4))<1e-9,'off the beat')
  assert.deepEqual([roll(at)[0],roll(at)[1]],[0,0]);assert(roll(at-.5)[0]===0)
  // While his eyes are on it, for as long as it takes to read date and name.
  assert(cues.looksOver-stands>1.9);assert(stands-at<=.4)
  let was=roll(at)
  for(let t=at;t<cues.lampOff;t+=1/60){
    const now=roll(t);assert(now[0]>=was[0]-1e-9&&now[2]>=was[2]-1e-9,'it goes back at '+t.toFixed(2))
    // Never a leap in its light: every place gets the page once, and the page only gets brighter.
    assert(now[2]-was[2]<.03);if(t>=stands)assert(now[0]>=1+gap&&Math.abs(now[1])<1e-9);was=now
  }
  assert.equal(was[2],1);assert(!asleep(cues.lampOff))
  // The finger is at its lowest right after the beat, never leaps, and lies as before in the end.
  let low=9,when=0,last=0
  for(let t=cues.eve.lifts-.1;t<cues.eve.lets+.1;t+=1/240){const y=press(t);assert(Math.abs(y-last)<.75,'the paw jumps at '+t.toFixed(3));last=y;if(y<low){low=y;when=t}}
  assert(Math.abs(when-at)<.09&&low<0);assert.equal(press(cues.eve.lifts),0);assert.equal(press(cues.eve.lets),0);assert.equal(press(30),0)
})

test('the page is on the card before he presses the key, and the film draws no picture for later',async()=>{
  const {Eve,at}=await load('/src/ending/landing/eve.ts'),{plan,rate}=await load('/src/ending/landing/bend.ts')
  const [[from,to]]=new Eve({}).goods({},false).uses
  assert(from<=at&&to>=cues.lampOff+.42,'it has to be there while the picture falls into a point')
  const last=Math.round(at*rate);let held,drawn
  for(let i=0;i<=60*(at+.3);i++){
    const t=Math.min(at,i/60),p=plan(t,922,692,held,drawn,last)
    if(p.draw!==undefined){assert(p.draw<=last,'picture '+p.draw+' is never seen');drawn={slot:p.draw,w:922,h:692}}
    if(p.send)held=drawn
  }
  assert.equal(held.slot,last)
})

test('a screen reader hears the landing in order, each line while its picture is on',async()=>{
  const {says}=await load('/src/ending/landing/times.ts'),{evening}=await load('/src/ending/landing/eve.ts'),lasts=cues.end
  assert(says[0][1].includes(evening.date)&&says[0][1].includes(evening.headline))
  says.forEach(([t,line],i)=>{
    // Time enough to say the one before: three words a second.
    assert.ok(t>=0&&t<lasts-3&&(!i||t-says[i-1][0]>=Math.min(3,says[i-1][1].split(' ').length/3)),line)
    // The headline is the paper's own.
    assert.ok(!/[!]| — /.test(line.replace(evening.headline,'')),line)
  })
  // Dots, lamp and word are named once they are there.
  const at=word=>says.find(([,line])=>line.includes(word))[0]
  assert.ok(at('three red dots')>=cues.dots[0]);assert.ok(Math.abs(at('switches the lamp off')-cues.lampOff)<1)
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
  shown(cues.room.overhead,cues.leaf.takes);shown(cues.leaf.settle,cues.paper[0]);shown(cues.dots[2]+.2,cues.lampOff);shown(cues.lampOff+.5,cues.sink[0]);shown(cues.word.clear,cues.word.fading);shown(cues.looksUp+.5,cues.back);shown(cues.digit.lands,cues.page.leave)
})

test('without motion a picture changes when one hears why',async()=>{
  const {stills}=await load('/src/ending/landing/index.ts'),shows=t=>stills.findLast(([at])=>t>=at)[1]
  // Right before it the picture is still from before, and right after it from after.
  for(const at of [...cues.scoot.map(s=>s.start),cues.lampOff,cues.keys,...flashes.filter(f=>f.at>26).map(f=>f.at)]){
    assert(shows(at-.01)<at,'too early at '+at);assert(shows(at)>=at,'too late at '+at)
  }
})

test('what throws his shadow moves without a jump, and starts from the paws one sees',async()=>{
  const {limbs}=await load('/src/ending/landing/limbs.ts'),{most}=await load('/src/ending/landing/through.ts')
  const far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
  for(const phone of [false,true])for(const [from,to] of [[4.4,8],[20,cues.lampOff+.49]]){
    let was
    for(let t=from;t<=to;t+=1/60){
      const now=limbs(t,phone);assert(now.length<=most)
      // Arms come first, and four bodies make one. No joint goes faster than a paw that reaches out.
      if(was)now.slice(0,8).forEach((l,i)=>assert(far(l.b,was[i].b)<.045,`${t.toFixed(3)}: body ${i} goes ${(far(l.b,was[i].b)*1000).toFixed()} mm`))
      was=now
    }
  }
  // Up to then only paws and pencil lie over the desk: every body is thin.
  for(const t of [0,2.5,4.9])assert(limbs(t,false).every(l=>Math.max(l.ra,l.rb)<=.03))
  assert.equal(limbs(cues.lampOff+.6,false).length,0)
})

test('the last news stands on the tube until the lamp goes off, and only then falls into a point',async()=>{
  const {asleep}=await load('/src/ending/landing/times.ts'),{Room,glows}=await load('/src/ending/landing/room.ts'),room=new Room({})
  for(let t=0;t<=cues.lampOff;t+=.05){assert(room.shows(t),'dark at '+t.toFixed(2));assert(!asleep(t));if(t>3)assert(glows(t).length,'no light round it at '+t.toFixed(2))}
  let [much,wide,high,line]=asleep(cues.lampOff+.001);assert(Math.abs(much-1)<.01&&wide>.99&&high>.99&&line<.01,'it starts as the whole picture')
  for(let t=cues.lampOff+.01;t<cues.lampOff+.42;t+=.01){const next=asleep(t);assert(next[1]<=wide&&next[2]<=high);[much,wide,high,line]=next}
  assert(wide<.02&&high<.02)
  // Nothing on it until his paws come down on the keys.
  for(const t of [cues.lampOff+.5,30,cues.back,cues.keys-.01])assert(!room.shows(t)&&!asleep(t)&&!glows(t).length,'on at '+t)
  assert(room.shows(cues.keys)&&glows(cues.keys+.7).length)
})

test('where a paw stops doing one thing and does the next, it goes on without a jump',async()=>{
  const {hand}=await load('/src/ending/landing/hand.ts'),{brightness,flashes}=await load('/src/ending/landing/times.ts')
  for(const phone of [false,true]){
    let was
    for(let t=cues.paws.left[0]+.01;t<cues.laid[1];t+=1/240){
      const h=hand(t,phone),now=h&&[h.at[0],h.at[1],600*h.angle,600*h.pencil]
      if(now&&was){const steps=now.map((v,i)=>v-was.at[i]);// The point starts and stops its circles at once; a paw that is suddenly elsewhere is more.
        if(was.steps)steps.forEach((v,i)=>assert(Math.abs(v-was.steps[i])<3.5,`a jump at ${t.toFixed(3)}, ${i}`));was={at:now,steps}}
      else was=now&&{at:now}
    }
  }
  for(const f of flashes)for(let t=f.at+.1;t<cues.end;t+=1/60)assert(Math.abs(brightness(f,t)-brightness(f,t-1/60))<.04,'the light of a burst ends at once at '+t.toFixed(2))
})

test('the page lies in the dark, still, before the gold light comes, and the willow falls as it always did',async()=>{
  const {brightness,burns,flashes,outside}=await load('/src/ending/landing/times.ts'),gold=flashes.find(f=>f.hold)
  assert(cues.sink[1]<=gold.whistle&&gold.at-cues.sink[1]>1&&cues.word.first===gold.at)
  assert(cues.sink[1]-cues.flashes[1].at>2.4,'the light before it is gone')
  for(let t=cues.sink[1];t<gold.at;t+=.02)assert(flashes.reduce((sum,f)=>sum+brightness(f,t),0)<.06,'not dark at '+t.toFixed(2))
  // On the paper it is brightest and whitest in the very first picture, and sinks to embers.
  const page=t=>outside(t).find(l=>l[3]>0),blue=t=>{const [r,,b]=page(t);return b/r}
  assert(blue(gold.at)>.8&&blue(cues.word.clear)<.6);let last=Infinity
  for(let t=gold.at;t<cues.close;t+=1/60){const v=page(t)[3];assert(v<last*1.012,'it flares up again at '+t.toFixed(2));last=v}
  assert(page(cues.word.fading)[3]>.3*page(cues.word.clear)[3])
  // From the bang on it is there at once, and in the window it hangs where it hung.
  assert(brightness(gold,gold.at)>1);assert(Math.abs(burns(gold,cues.close)-2.06)<.002&&Math.abs(burns(gold,32.4)-2.65)<.01)
  for(let t=gold.at;t<cues.close+2;t+=1/60){const d=burns(gold,t+1/60)-burns(gold,t);assert(d>0&&d<1/59,'its age jumps at '+t.toFixed(2))}
})

test('the lever goes over in one movement, is half way at the click, and then stays off',async()=>{
  const {lever}=await load('/src/ending/landing/lever.ts'),{stills}=await load('/src/ending/landing/index.ts'),{leans:[on,half,off]}=JSON.parse(readFileSync('art/ending/landing/lever.json','utf8'))
  assert(on<half&&half<off);assert.equal(lever(0),on);assert.equal(lever(cues.press.touches-.02),on)
  for(const t of [cues.lampOff+.11,24,cues.end])assert.equal(lever(t),off)
  // A still never shows it on its way.
  for(const [,t] of stills)assert(Math.min(Math.abs(lever(t)-on),Math.abs(lever(t)-off))<.5,'on its way in the still at '+t)
  // The light goes as it passes the middle, to within half a picture.
  assert(lever(cues.lampOff-1/120)<half&&lever(cues.lampOff+1/120)>half)
  for(let t=cues.press.touches-.02;t<cues.lampOff+.03;t+=1/240)assert(lever(t+1/240)>=lever(t)-1e-9,'back at '+t.toFixed(3))
})

test('the shadow on the floor stands where his stool stands, and changes without a jump',async()=>{
  const {between,stands,tiles}=await load('/src/ending/landing/ground.ts'),{seat,aside}=await load('/src/ending/landing/seat.ts'),{seatOn}=await load('/src/ending/landing/him.ts')
  for(const by of ['night','lamp']){
    let last
    for(let t=0;t<=cues.end;t+=1/60){
      const [a,b,k]=between(t,by),now=new Array(tiles[0]*tiles[1]).fill(0);now[a]+=1-k;now[b]+=k
      assert(k>=0&&k<=1);assert(now.every(v=>v>=0)&&now.length===tiles[0]*tiles[1])
      if(last)assert(Math.max(...now.map((v,i)=>Math.abs(v-last[i])))<.13,by+' jumps at '+t.toFixed(2))
      last=now
    }
  }
  for(const [w,h] of [[1920,1080],[1080,1920],[1080,2340]])for(let t=0;t<=cues.end;t+=.05){
    if(aside(t)>0)continue
    // His painting notes its seat to a tenth.
    const at=seatOn(seat(t)),[x,y]=stands(t,w,h);assert(Math.hypot(at.x-x,at.y-y)<.1,'beside it at '+t.toFixed(2))
  }
})

test('his paintings come before they are seen, go when their part is over, and nobody sees a place without him',async()=>{
  const {Supply}=await load('/src/ending/landing/supply.ts'),here=new Set()
  // Each takes thirty small steps, and one of them waits for its file.
  const good=(name,...uses)=>({uses,*bring(){for(let i=0;i<30;i++)yield i===3?'wait':'work';here.add(name)},drop(){here.delete(name)}})
  const goods=[good('taps',[0,6]),good('slides',[5.6,8.8]),good('sits',[19.8,24]),good('sill',[24,31]),good('close',[30.8,38.4]),good('keys',[38.4,50])]
  const fresh=()=>{here.clear();return new Supply(goods)},through=(s,t,soon)=>{let n=0;for(let x=s.step(t,soon);x;x=s.step(t,soon))assert(++n<1000,'it never ends');return n}
  const seen=t=>goods.filter(g=>g.uses.some(([a,b])=>t>=a&&t<=b)).length
  // Played through at thirty frames a second, three steps in each, it is never late.
  let s=fresh(),most=0;for(const x of s.open(0))assert(x);assert.equal(here.size,1,'only the first before the film gets there')
  for(let t=0;t<49.6;t+=1/30){assert(s.shows(t),'late at '+t.toFixed(2));for(let i=0;i<3;i++)s.step(t);most=Math.max(most,here.size)}
  assert(most<=3,'and not all at once: '+most)
  // Wherever somebody jumps to, forwards or back.
  for(const t of [32.3,5.7,24,49,.2,22,38.4]){
    s.step(t)
    for(let n=0;!s.whole(t);n++){assert(s.step(t),'nothing left to do, and yet it is not there at '+t);assert(n<1000)}
    assert(s.shows(t));through(s,t);assert(here.size>=seen(t));assert.equal(s.step(t),undefined);assert.equal(through(s,t),0,'and then it costs nothing')
  }
  // Without motion the next picture is there with the one that is shown.
  s=fresh();through(s,5,32);assert(s.shows(5)&&s.shows(32));through(s,32);assert(s.shows(32)&&!here.has('taps'))
  s.close();assert.equal(here.size,0);assert(!s.shows(5))
})

test('when the browser loses its graphics, a paused picture comes back by itself, and only where somebody looks',async()=>{
  const heard={},page={width:1600,height:900,hidden:false,getContext:()=>new Proxy({},{get:(o,k)=>()=>{},set:()=>true})}
  const {make}=await load('/src/ending/landing/index.ts'),{Supply}=await load('/src/ending/landing/supply.ts')
  const was=globalThis.document;globalThis.document={createElement:()=>({getContext(){},addEventListener(what,f){(heard[what]??=[]).push(f)}})}
  const f=make({canvas:page})
  const drawn=[],built=[],tell=what=>{for(const f of heard[what])f({preventDefault(){}})},pause=ms=>new Promise(go=>setTimeout(go,ms))
  // However slow the machine is: it waits for what should happen, and gives up after so many turns.
  const until=async there=>{for(let n=0;!there()&&n<5000;n++)await pause(1)}
  let done=0
  f.build=function*(t){f.glass={dispose(){}};built.push(t);for(done=0;done<40;done++)yield done%9?'work':'wait';f.supply=new Supply([]);f.ready=true}
  f.next=()=>undefined;f.bend={};f.desk=(c,w,h,t)=>drawn.push(t);f.window={draw:(c,w,h,t)=>drawn.push(t)}
  for(const step of f.prepare(14.2))assert(step)
  f.frameAt(14.2,false);assert.deepEqual(drawn,[14.2]);assert(f.whole(14.2))
  // Paused: nobody asks for a picture any more.
  tell('webglcontextlost');assert(!f.whole(14.2));assert.equal(f.step(14.2),'wait','until the graphics are back');await pause(20);assert.equal(built.length,1)
  tell('webglcontextrestored');await until(()=>drawn.length>1);await pause(50);assert.deepEqual(built,[14.2,14.2]);assert.deepEqual(drawn,[14.2,14.2],'the same picture again, once');assert(f.whole(14.2))
  // Lost once more while it is built: from the start, and still only one picture.
  done=0;tell('webglcontextlost');tell('webglcontextrestored');await until(()=>done>9);assert(!f.whole(14.2));tell('webglcontextlost');tell('webglcontextrestored');await until(()=>drawn.length>2);await pause(50)
  assert.equal(built.length,4);assert.equal(drawn.length,3)
  // December or the credits are on: it draws nothing over them, and is built when somebody comes back.
  page.hidden=true;tell('webglcontextlost');tell('webglcontextrestored');await pause(100);assert.equal(drawn.length,3);assert(!f.whole(33))
  page.hidden=false;f.frameAt(33,false);for(let n=0;!f.whole(33);n++){assert(f.step(33));assert(n<100)}
  f.frameAt(33,false);assert.equal(drawn.at(-1),33)
  // Nobody needs it any more.
  tell('webglcontextlost');tell('webglcontextrestored');f.glass=undefined;f.dispose();const n=drawn.length;await pause(100);assert.equal(drawn.length,n)
  globalThis.document=was
})

test('he watches the last and largest burst with open eyes',async()=>{
  const {blinks}=await load('/src/ending/landing/window.ts'),last=flashes.at(-1).at
  for(let t=last-.2;t<last+2;t+=.02)assert.equal(blinks(t),0,'at '+t.toFixed(2))
  let shut=0;for(let t=cues.looksUp+.2;t<last;t+=.01)shut=Math.max(shut,blinks(t));assert(shut>.9,'he blinks before it')
})

test('a browser that can not unpack his movement by itself does it with a script, to the byte',async()=>{
  const {unpacked}=await load('/src/ending/landing/nets.ts'),own=globalThis.DecompressionStream
  for(const name of ['slides','pulls','returns']){
    const packed=readFileSync('public/ending/landing/'+name+'.bin'),right=gunzipSync(packed)
    try{
      for(const has of [own,undefined]){globalThis.DecompressionStream=has;const got=await unpacked(new Response(packed));assert(got instanceof ArrayBuffer);assert(right.equals(Buffer.from(got)),name)}
    }finally{globalThis.DecompressionStream=own}
  }
})
test('his movement is unpacked in portions with a pause in between, and a file that breaks off is refused',async()=>{
  const {unpacked}=await load('/src/ending/landing/nets.ts'),packed=readFileSync('public/ending/landing/pulls.bin'),right=gunzipSync(packed)
  const {setTimeout:later}=globalThis,now=performance.now;let pauses=0,clock=0
  // Every look at the clock finds it five milliseconds later.
  performance.now=()=>clock+=5
  globalThis.setTimeout=(go,ms,...more)=>{if(!ms)pauses++;return later(go,ms,...more)}
  try{assert(right.equals(Buffer.from(await unpacked(new Response(packed)))));assert(pauses>=Math.floor(packed.length/32768),pauses+' pauses')}
  finally{performance.now=now;globalThis.setTimeout=later}
  await assert.rejects(unpacked(new Response(packed.subarray(0,packed.length>>1))))
})
test('site and offline film take along exactly the pictures that the landing loads',async()=>{
  const {files}=await load('/src/ending/landing/index.ts'),{himNets}=await load('/src/ending/landing/him.ts'),{files:taken}=await load('/src/ending/files.ts')
  assert.deepEqual([...taken.landing].sort(),[...new Set([...Object.values(files),...himNets].filter(f=>f.startsWith('ending/landing/')))].sort())
})
test('every picture of the landing is used, and every used picture is there',async()=>{
  const {files}=await load('/src/ending/landing/index.ts'),{himNets}=await load('/src/ending/landing/him.ts'),of='ending/landing/'
  const wanted=new Set([...Object.values(files),...himNets].filter(f=>f.startsWith(of)).map(f=>f.slice(of.length)))
  assert.deepEqual(readdirSync('public/'+of).sort(),[...wanted].sort())
})

// The landing is built in many small steps, and somebody may turn the phone between any two of
// them. The page, its leaf and its word are printed for upright or wide only. So the canvas turns
// here at different steps, on the canvases of lib/graphics.mjs, which write down what is drawn on
// them and from where. Afterwards every picture has to be drawn as if the phone had been held that
// way from the start. From here on this file has a document: these tests stay the last ones.
const wide=[1280,720],upright=[720,1280],rest=()=>new Promise(go=>setTimeout(go,1))
// In the room, on the way to the page, the leaf, the pencil, back up, the word in the light, the last dot.
const moments=[cues.room.wide,(cues.room.leave+cues.room.overhead)/2,(cues.leaf.lift+cues.leaf.settle)/2,cues.dots[1]+.3,(cues.rise[0]+cues.rise[1])/2,cues.word.clear,cues.page.over+.4]
// By the name of the browser's maker: some ways are Chrome's alone.
const scenes={}
const drawnScene=(vendor='')=>scenes[vendor]??=(async()=>{
  const place=url=>'public/'+url.replace(/^\.\//,'').replace(/\?.*/,'')
  browser(async at=>{const {width,height}=await sharp(typeof at==='string'?place(at):Buffer.from(await at.arrayBuffer())).metadata();return [width,height]},{vendor})
  globalThis.fetch=async url=>new Response(readFileSync(place(String(url))))
  // Loaded once more: what is loaded already has found no document.
  const own=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
  test.after(()=>own.close())
  const {make}=await own.ssrLoadModule('/src/ending/landing/index.ts'),{resource}=await own.ssrLoadModule('/src/overture/stream.ts')
  return {make,picture:async path=>{const im=new Image();im.src=resource(path);await im.decode();return im}}
})()
// Builds it and says what every moment draws. `turn` is asked before every step, and gives the
// new size when the phone is turned there. `lost`: the graphics stop once it is built, and it
// turns while everything is built again.
async function built(size,lost=false,turn=()=>undefined,vendor=''){
  const {make,picture}=await drawnScene(vendor),canvas=forever(new Canvas(...size)),news=forever(new Canvas(1600,900))
  const f=make({canvas,picture,film:()=>news,alone:false}),{proof,build}=f;let asks=!lost
  f.proof=function*(){f.proofs=0;for(const step of proof.call(f)){f.proofs++;yield step}f.proven=true;yield 'work'}
  f.build=function*(t){f.supply=undefined;f.proven=false;f.proofs=0;for(const step of build.call(f,t)){const to=asks&&turn(f);if(to)f.resize(...to);yield step}}
  f.resize(...size)
  // One step. There is none once it has given up, and from then on the landing is dark.
  const go=async t=>{const step=f.step(t);assert(step,'the landing can no longer be built');if(step==='wait')await rest()}
  try{
    for(const step of f.prepare(moments[0]))if(step==='wait')await rest()
    if(lost){asks=true;stop();while(!f.ready)await go(moments[0])}
    assert.equal(f.phone,canvas.height>canvas.width,'printed for the way the phone is held')
    const drawn=[]
    for(const t of moments){
      while(!f.whole(t))await go(t)
      // Some light is painted once and kept: the second picture has only what every picture has.
      f.frameAt(t,false);drawn.push(acted(()=>f.frameAt(t,false)).map(a=>a.what).join('\n'))
    }
    return drawn
  }finally{f.dispose()}
}
for(const vendor of ['','Google Inc.'])for(const [name,from,to] of [['upright',wide,upright],['wide',upright,wide]])for(const lost of [false,true])
test((vendor?'in Chrome ':'')+'whoever turns the phone to '+name+' while the landing is built'+(lost?' again after a stop of the graphics':'')+' gets the picture of a phone held that way from the start',async()=>{
  const right=await built(to,false,undefined,vendor),before=await built(from,false,undefined,vendor)
  assert(right.every((d,i)=>d&&d!==before[i]),'both shapes are drawn, and differ')
  // Turned at each of `turns`, one after the other: [when, to which size].
  const turned=async(what,wanted,...turns)=>{
    const left=[...turns],drawn=await built(from,lost,f=>left.length&&left[0][0](f)?left.shift()[1]:undefined,vendor)
    assert(!left.length,what+': never turned');drawn.forEach((d,i)=>assert(d===wanted[i],`turned ${what}: another picture at ${moments[i].toFixed(2)}`))
  }
  const printing=f=>f.phone!==undefined,printed=f=>f.supply,proving=f=>f.proofs>2,proven=f=>f.proven,next=()=>true,other=f=>f.phone===(to===upright)
  await turned('while the page is printed',right,[printing,to])
  await turned('when it is printed',right,[printed,to])
  await turned('while every shader draws once',right,[proving,to])
  await turned('after that',right,[proven,to])
  await turned('there and back at once',before,[printed,to],[next,from])
  await turned('there, and back while the other page is printed',before,[printed,to],[other,from])
  await turned('there, back, and there again',right,[printed,to],[other,from],[proving,to])
  await turned('there at the very end, and back while that page is printed',before,[proven,to],[other,from])
})

// How he moves comes in three files, and a file can get lost on its way.
for(const [name,needs] of [['slides',2],['pulls',24],['returns',39]])
test('while the file with his movement at '+needs+' s is missing, every other moment still comes, and that one as soon as the file is there',async()=>{
  const {make,picture}=await drawnScene(),canvas=forever(new Canvas(...wide)),news=forever(new Canvas(1600,900)),was=globalThis.fetch
  let lost=true,asked=0
  globalThis.fetch=async url=>{if(!String(url).includes(name+'.bin'))return was(url);asked++;if(lost)throw Error('no network');return was(url)}
  const f=make({canvas,picture,film:()=>news,alone:false});f.resize(...wide)
  const comes=async(t,ms)=>{for(const end=performance.now()+ms;!f.whole(t);)if(performance.now()>end)return false;else if(f.step(t)==='wait')await rest();return true}
  try{
    // Built for the very start, as in the film.
    const end=performance.now()+20000
    for(const step of f.prepare(0)){assert(performance.now()<end,'it is never built');if(step==='wait')await rest()}
    for(const t of [2,10,24,33,39,45,10,2].filter(t=>t!==needs)){assert(await comes(t,20000),t+' s waits for a file that it does not need');f.frameAt(t,false)}
    assert(!await comes(needs,2500),'and this one can not be there');assert.equal(acted(()=>f.frameAt(needs,false)).length,0,'no picture is drawn without him')
    assert(asked>1,'it is asked for again')
    lost=false;assert(await comes(needs,20000),'it comes with the file');f.frameAt(needs,false)
    // Paused there when the graphics stop: nobody asks for a picture, and the file takes longer than all else.
    lost=true;let shown=0;const {frameAt}=f;f.frameAt=(t,low)=>{frameAt.call(f,t,low);if(f.whole(t))shown++}
    stop();for(const end=performance.now()+20000;!f.ready;await rest())assert(performance.now()<end,'it is never built again')
    assert.equal(shown,0);lost=false;for(const end=performance.now()+20000;!shown;await rest())assert(performance.now()<end,'the paused picture never comes back')
  }finally{f.dispose();globalThis.fetch=was}
})

// Right after a stop of the graphics a browser may refuse to unpack a picture, and later do it.
for(const [name,times,how] of [['once',1,'whole'],['for good',99,'without it']])
test('a painting that breaks off '+name+' while it is unpacked: the paused picture still comes back by itself, '+how,async()=>{
  const {make,picture}=await drawnScene(),{Supply}=await load('/src/ending/landing/supply.ts'),canvas=forever(new Canvas(...wide)),news=forever(new Canvas(1600,900)),said=console.error
  const f=make({canvas,picture,film:()=>news,alone:false});f.resize(...wide)
  let left=0,here=false,tries=0,shown=[];console.error=()=>{}
  try{
    for(const step of f.prepare(24))if(step==='wait')await rest()
    const {frameAt}=f;f.frameAt=(t,low)=>{frameAt.call(f,t,low);if(f.whole(t))shown.push(here)}
    // Its file is late too: so the landing stands before it is there, and nobody asks for a picture.
    const {build}=f;f.build=function*(t){
      yield* build.call(f,t)
      let late=20;here=false;left=times;f.supply.close()
      f.supply=new Supply([{uses:[[20,30]],*bring(){while(late-->0)yield 'wait';yield 'work';tries++;if(left-->0)throw Error('not unpacked');here=true},drop(){here=false}}])
    }
    stop();for(const end=performance.now()+20000;!shown.length;await rest())assert(performance.now()<end,'the paused picture never comes back')
    assert.deepEqual(shown,[times===1]);assert.equal(tries,times===1?2:3)
  }finally{console.error=said;f.dispose()}
})
for(const fails of [false,true])
test("May's monitor is cut out of its painting "+(fails?'as before when that can’t be unpacked':'once that is unpacked, and the painting is let go'),async()=>{
  const {make,picture}=await drawnScene(),canvas=forever(new Canvas(...wide)),news=forever(new Canvas(1600,900)),was=globalThis.createImageBitmap
  const f=make({canvas,picture,film:()=>news,alone:false});f.resize(...wide)
  let tries=0,room;const open=new Set(),cuts=[]
  globalThis.createImageBitmap=async(im,...how)=>{
    if(im!==f.art.near||room?.monitor)return was(im,...how)
    tries++;if(fails)throw Error('not unpacked')
    const b=await was(im,...how),{close}=b;open.add(b)
    b.close=()=>{open.delete(b);close.call(b)}
    return b
  }
  try{
    for(const step of f.prepare(24)){
      if(f.inside&&!room){room=f.inside;const {cutOut}=room;room.cutOut=function(){cuts.push(open.size);return cutOut.call(this)}}
      if(cuts.length===1&&room.monitor&&step!=='work')assert.equal(open.size,0)
      if(step==='wait')await rest()
    }
    assert(f.ready);assert(room.monitor);assert(tries>0);assert.deepEqual(cuts,[fails?0:1]);assert.equal(open.size,0)
  }finally{globalThis.createImageBitmap=was;f.dispose()}
})

// Once it stands, a turn gets all of the other page at once. Nobody gives the browser a turn meanwhile.
for(const vendor of ['','Google Inc.'])for(const [name,from,to] of [['upright',wide,upright],['wide',upright,wide]])
test((vendor?'in Chrome ':'')+'turned '+name+' and back when it stands, again and again, the landing has both pages, and never waits for the browser in between',async()=>{
  const {make,picture}=await drawnScene(vendor),canvas=forever(new Canvas(...from)),news=forever(new Canvas(1600,900)),cut=globalThis.createImageBitmap
  const f=make({canvas,picture,film:()=>news,alone:false});f.resize(...from)
  try{
    for(const step of f.prepare(24))if(step==='wait')await rest()
    assert(f.ready);const pages=f.lying.pages
    assert.equal(pages.size,2);let asked=0
    globalThis.createImageBitmap=(...a)=>{asked++;return cut(...a)}
    f.resize(...to);assert.equal(pages.size,4);assert.equal(asked,0);assert.equal(f.phone,to[1]>to[0])
    for(const size of [from,to,[to[0]-9,to[1]-7],from,to]){f.resize(...size);f.frameAt(24,false);assert.equal(f.phone,size[1]>size[0])}
    assert.equal(pages.size,4);assert(f.ready)
  }finally{globalThis.createImageBitmap=cut;f.dispose()}
})
test('in Chrome the pad’s strips fail once: its pixels are read as elsewhere, and the landing stands',async()=>{
  const {make,picture}=await drawnScene('Google Inc.'),canvas=forever(new Canvas(...wide)),news=forever(new Canvas(1600,900)),cut=globalThis.createImageBitmap
  const f=make({canvas,picture,film:()=>news,alone:false});f.resize(...wide)
  let strips=0,refused=0
  globalThis.createImageBitmap=async(from,...how)=>{
    if(from instanceof Canvas&&f.phone!==undefined&&!f.supply){strips++;if(!refused){refused++;throw Error('no room')}}
    return cut(from,...how)
  }
  try{
    for(const step of f.prepare(24))if(step==='wait')await rest()
    assert(f.ready);assert.equal(refused,1);assert(strips>5);assert.equal(f.lying.pages.size,2)
  }finally{globalThis.createImageBitmap=cut;f.dispose()}
})
// Whoever watches the film gets there with time to spare. A jump doesn't, and has everything asked for at once.
for(const early of [true,false])
test(early?'with time to spare its pictures come two at a time, and the six largest one after another':'after a jump all its pictures are asked for at once',async()=>{
  const {make,picture}=await drawnScene(),canvas=forever(new Canvas(...wide)),news=forever(new Canvas(1600,900)),open=new Set(),large=/(slides|pulls|pulls-2|returns|\/room|room-night)\.webp$/
  let most=0,big=0,after=0,all=0
  const f=make({canvas,film:()=>news,alone:false,picture:async file=>{
    if([...open].some(o=>large.test(o)))after++
    open.add(file);all++;most=Math.max(most,open.size);big=Math.max(big,[...open].filter(o=>large.test(o)).length)
    try{const im=await picture(file);await rest();return im}finally{open.delete(file)}
  }});f.resize(...wide)
  try{
    for(const step of f.prepare(0,early))if(step==='wait')await rest()
    assert(f.ready);assert(all>=30,all+' pictures')
    if(early)assert.deepEqual([most,big,after],[2,1,0]);else assert.deepEqual([most>=30,big],[true,6])
  }finally{f.dispose()}
})
// The dots as one sees them from close by are most of the sums, and only the last two seconds show them.
test('the landing stands before its dots are there from close by, and never shows the last page without them',async()=>{
  // Loaded for itself: what was summed up once stays.
  const {make,picture}=await drawnScene('Somebody'),canvas=forever(new Canvas(...wide)),news=forever(new Canvas(1600,900)),{ImageData:Own}=globalThis
  let soon=true,dots=0;canvas.hidden=true;const {over}=cues.page
  globalThis.ImageData=class extends Own{constructor(...a){super(...a);if(this.width===this.height&&this.width>550)dots++}}
  const f=make({canvas,picture,film:()=>news,alone:false,soon:()=>soon});f.resize(...wide)
  const step=async t=>{const s=f.step(t);if(s==='wait')await rest();return s},all=async t=>{for(let n=0;await step(t);n++)assert(n<9e4,'it never ends')}
  try{
    for(const s of f.prepare(0))if(s==='wait')await rest()
    // The file with his movement may still be on its way when all else is built. Then he comes with it, and nobody sees the place before.
    while(!f.whole(0))assert(await step(0),'it never stands')
    assert.equal(dots,0,'and has not summed up what comes 47 seconds later')
    while(f.grace(0)===undefined)assert(await step(0));
    assert(Math.abs(f.grace(0)-(over-1))<1e-9)
    assert.equal(dots,0,'they come last, and without any hurry')
    // Drawing a picture leaves them alone: they come after it, or each picture would carry them twice.
    do await step(over-15);while(!f.supply.whole(over-15)||f.grace(over-15)===undefined)
    const {next}=f;let steps=0;f.next=t=>{steps++;return next.call(f,t)}
    canvas.hidden=false;for(let i=0;i<9;i++)f.frameAt(over-15,false);assert.equal(steps,0);canvas.hidden=true;delete f.next
    // Somebody comes into it shortly before the last page: one wait, and then none any more.
    while(!f.whole(over-10))assert(await step(over-10))
    assert.equal(f.grace(over-10),undefined);assert.equal(dots,3);assert(f.whole(over+.5));f.frameAt(over+.5,false);assert.equal(dots,3)
    // Turned in December, its frames print the other page, and nothing stands still for it.
    canvas.hidden=true;await all(0);const {pages}=f.lying
    f.resize(...upright);assert.equal(pages.size,2,'nothing of it at once');await all(0);assert.equal(pages.size,4);assert.equal(dots,6)
    // Whoever is in the landing sees no page of the other shape: what is left of it comes at once.
    f.lying.pages.clear();f.leaf.sides.clear();f.resize(...wide);assert.equal(pages.size,0);await step(0);f.frameAt(0,false);assert(pages.size>=2);assert.equal(f.phone,false)
    // Behind the landing nobody carries it along.
    f.lying.pages.clear();soon=false;f.resize(...upright);assert(pages.size>=2)
  }finally{globalThis.ImageData=Own;f.dispose()}
})
test('turned shortly before the last page, the landing makes the dots of that shape only',async()=>{
  const {make,picture}=await drawnScene('Somebody else'),canvas=forever(new Canvas(...wide)),news=forever(new Canvas(1600,900)),{ImageData:Own}=globalThis,made=[]
  globalThis.ImageData=class extends Own{constructor(...a){super(...a);if(this.width===this.height&&this.width>550)made.push(this.width)}}
  const f=make({canvas,picture,film:()=>news,alone:false});f.resize(...wide)
  try{
    for(const s of f.prepare(0))if(s==='wait')await rest()
    while(f.grace(0)===undefined)if(f.step(0)==='wait')await rest()
    for(let i=0;i<5;i++)f.step(0)
    // They are on their way for the one shape when somebody turns to the other.
    assert.deepEqual(made,[]);f.last=cues.page.over-5;f.resize(...upright);assert.deepEqual(made,[600,600,600])
    f.frameAt(cues.page.over+.5,false);assert.equal(made.length,3)
  }finally{globalThis.ImageData=Own;f.dispose()}
})
test('whoever plays on through the landing is never held up for the dots before a second is left',async()=>{
  const {make}=await drawnScene('Somebody'),f=make({canvas:forever(new Canvas(...wide)),film:()=>{},alone:false}),{over}=cues.page
  Object.assign(f,{ready:true,phone:false,supply:{whole:()=>true,close(){}}})
  // From the start, and after a jump that leaves time enough. Held for something else, the clock is a hair behind.
  for(const from of [0,over-21])for(let t=from;t<over-1.1;t+=.1)assert(f.whole(t)&&f.whole(t-.008),'held at '+t)
  assert(!f.whole(over-.9),'but not shown without them');assert(!f.whole(over-15),'a jump that leaves too little time has them in its own wait')
  f.waxed=false;assert(f.whole(over-15)&&f.whole(over+1));f.phone=true;assert(!f.whole(over+1),'the other shape has others')
  // The graphics stop while somebody plays through the landing: that wait has the dots in it as well.
  f.phone=false;f.stood=over-12;f.waxed=undefined;assert(f.whole(over-11.98));f.lost();f.ready=true;assert(!f.whole(over-11.98),'or a second wait comes right before the end')
})
test('whoever needs something at once is told when it would wait for the browser for good',async()=>{
  const {now}=await load('/src/ending/landing/slice.ts');let closed=0
  assert.equal(now(function*(){for(let i=0;i<500;i++){yield 'wait';yield 'work'}return 7}()),7)
  assert.throws(()=>now(function*(){try{for(;;)yield 'wait'}finally{closed++}}()),/Waits for the browser/);assert.equal(closed,1)
})
