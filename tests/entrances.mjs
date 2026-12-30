import assert from 'node:assert/strict'
import test from 'node:test'

// Things come onto the picture for a reason: from beyond its edge, one after the
// other, or together with what they measure. Draw the scenes and note what is drawn.
globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
globalThis.document={createElement:()=>({getContext:()=>pen([],1,1)})}
const {watermark}=await import('../src/august/wordmark.ts')
const {network}=await import('../src/august/inquiry.ts')
const {work}=await import('../src/august/window.ts')
const {cues}=await import('../src/august/timing.ts')
const {library}=await import('../src/september/papers.ts')
const {hearings,handStamp,press}=await import('../src/september/records.ts')
const {voice}=await import('../src/november/workshop/voice.ts')
const {pledge}=await import('../src/november/workshop/pledge.ts')
const {filing}=await import('../src/october/filing.ts')
const {gantry}=await import('../src/july/express.ts')
const {carriageWindow}=await import('../src/july/passenger.ts')
const picture={complete:true,naturalWidth:2060,naturalHeight:1159,width:2060,height:1159}
const art=new Proxy({},{get:()=>picture})
function pen(seen,width,height){
  const stack=[],gradient={addColorStop(){}}
  let m=[1,0,0,1,0,0]
  const times=([a,b,c,d,e,f],[g,h,i,j,k,l])=>[a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f]
  const area=(x,y,w,h)=>{seen.push({corners:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]])})}
  const known={
    fillRect:area,drawImage(_,...at){if(at.length>=4)area(...at.slice(-4))},
    save(){stack.push([m,own.globalAlpha])},restore(){[m,own.globalAlpha]=stack.pop()},
    translate(x,y){m=times(m,[1,0,0,1,x,y])},scale(x,y){m=times(m,[x,0,0,y,0,0])},
    rotate(a){m=times(m,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0])},
    transform(...n){m=times(m,n)},measureText:t=>({width:t.length*9}),
    fillText(text,x,y){seen.push({text,alpha:own.globalAlpha,x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]})},
    stroke(){if(own.globalCompositeOperation==='screen'&&own.strokeStyle==='#ffe69b')seen.push({trail:own.lineWidth*Math.hypot(m[0],m[1])})},
    arc(x,y,r){seen.push({arc:r,alpha:own.globalAlpha,x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5],size:r*Math.hypot(m[0],m[1])})}
  }
  const own={globalAlpha:1,canvas:{width,height}}
  return new Proxy(own,{get:(_,k)=>k in own?own[k]:known[k]??(k.startsWith?.('create')?()=>gradient:()=>{})})
}
const shapes=[[1280,720],[1560,720],[960,720],[720,1280]]
function drawn(scene,w,h,t,low=false){
  const seen=[]
  scene(pen(seen,w,h),w,h,t,art,low)
  return seen
}
const said=(seen,part)=>seen.filter(s=>s.text?.includes(part)&&s.alpha>.02)

test('the magnifier comes in whole from beyond the edge of the picture',()=>{
  for(const [w,h] of shapes){
    // The glass itself is the only thing here that is cut with a radius of 55.
    const glass=t=>drawn(watermark,w,h,t).find(s=>s.arc===55)
    const first=glass(47.66)
    assert.ok(first.x-first.size>w,'already in the picture '+w+'x'+h)
    for(let t=47.63;t<cues.lens;t+=1/60)assert.equal(glass(t).alpha,1)
    const there=glass(cues.lens)
    assert.ok(there.x+there.size<w&&there.y-there.size>0)
  }
})

test('one line about the agents is gone before the next stands in its place',()=>{
  for(let t=78;t<84;t+=1/60){
    const seen=drawn(network,1280,720,t)
    assert.ok(!said(seen,'messages').length||!said(seen,'joined').length,'two lines at '+t)
  }
  assert.equal(said(drawn(network,1280,720,81.3),'messages')[0].alpha,1)
  assert.equal(said(drawn(network,1280,720,82.3),'joined')[0].alpha,1)
})

test('a number counts with its line or bar and ends on the reported value',()=>{
  const percent=seen=>seen.filter(s=>/\d%$/.test(s.text)&&s.text!=='0%').map(s=>s.text)
  assert.deepEqual(percent(drawn(work,1280,720,44)),['+10%','−11%'])
  assert.deepEqual(percent(drawn(work,1280,720,44,true)),['+10%','−11%'])
  assert.deepEqual(percent(drawn(library,1280,720,143)),['33.9%','55.1%'])
  // October's brass rods, by their amounts in billions.
  const rods=t=>drawn(filing,1280,720,t).filter(s=>/^\$[\d.]+B$/.test(s.text)).map(s=>s.text)
  assert.deepEqual(rods(152.5),['$1.2B','$16.3B'])
  assert.equal(rods(150.1).length,1,'the two figures would touch')
  assert.ok(parseFloat(rods(150.6)[1].slice(1))<9)
  let last=0
  for(let t=cues.compare[0];t<41;t+=1/30){
    const now=Number(percent(drawn(work,1280,720,t))[0]?.match(/\d+/)[0]??0)
    assert.ok(now>=last&&now<=10);last=now
  }
  assert.ok(parseFloat(percent(drawn(library,1280,720,138.2))[0])<20)
})

test('nothing of the Pandoc test stands on the coin before it',()=>{
  assert.equal(said(drawn(library,1280,720,137.23),'agent').length,0)
  assert.equal(said(drawn(library,1280,720,137.7),'agent').length,2)
})

test('a rubber stamp presses PROPOSAL onto the page and leaves the picture again',()=>{
  const right=400
  assert.equal(handStamp(press-.71,right),undefined)
  assert.ok(handStamp(press-.69,right).x>right+37)
  assert.ok(handStamp(press+.94,right).x>right+37)
  assert.ok(handStamp(press-.25,right).lift===1&&handStamp(press,right).lift===0)
  const at=t=>said(drawn(hearings,1280,720,t),'PROPOSAL').length
  assert.deepEqual([at(press-.01),at(press),at(158.01)],[0,1,1])
  let last=handStamp(press-.7,right)
  for(let t=press-.69;t<press+.94;t+=1/60){
    const q=handStamp(t,right)
    assert.ok(Math.hypot(q.x-last.x,q.y-last.y)<14&&Math.abs(q.lift-last.lift)<.15,'jump at '+t)
    last=q
  }
})

test('the light that goes into the monitor takes its trail in before it fills the picture',()=>{
  // Each stroke of the trail is as wide as its line. Compare it with the picture.
  const widest=t=>Math.max(0,...drawn(voice,1280,720,t).filter(s=>s.trail).map(s=>s.trail))
  assert.ok(widest(6.9)>0)
  assert.equal(widest(7.5),0)
})

test('the Paris page has its title from the start',()=>{
  for(const t of [30.3,30.6,30.9,33,35.7])assert.equal(said(drawn(pledge,1280,720,t),'Paris Call')[0].alpha,1,'title at '+t)
})

// How much of the picture a rectangle covers, whichever way it leans: 0 to 1.
function covered(corners,w,h){
  let shape=corners
  for(const [k,edge,side] of [[0,0,1],[0,w,-1],[1,0,1],[1,h,-1]])shape=shape.flatMap((p,i)=>{
    const q=shape[(i+1)%shape.length],a=(p[k]-edge)*side,b=(q[k]-edge)*side,cut=()=>[0,1].map(n=>p[n]+(q[n]-p[n])*a/(a-b))
    return a>=0?b>=0?[p]:[p,cut()]:b>0?[cut()]:[]
  })
  return Math.abs(shape.reduce((sum,[x,y],i)=>{const [u,v]=shape[(i+1)%shape.length];return sum+x*v-u*y},0))/2/w/h
}
const upright=[...shapes,[768,1024],[390,844],[344,912],[2560,1080]]
test('the leaning braces of July pass the lens from edge to edge, and none is suddenly there',()=>{
  for(const [w,h] of upright){
    const seen=t=>drawn((c,w,h,t)=>gantry(c,w,h,t),w,h,t).reduce((sum,s)=>sum+covered(s.corners,w,h),0)
    let last=seen(4.5)
    assert.equal(last,0)
    for(let t=4.5;t<8.5;t+=1/600){const now=seen(t);assert.ok(Math.abs(now-last)<.004,w+'x'+h+' at '+t+': '+(now-last));last=now}
    assert.ok(seen(6.82)>.1);assert.equal(last,0)
  }
})
test('the train window comes in from beyond the edge, its sill as well, and stands as before',()=>{
  const at=(w,h,arrive)=>drawn((c,w,h)=>carriageWindow(c,w,h,80,false,picture,arrive),w,h,0).filter(s=>s.corners)
  for(const [w,h] of upright){
    assert.ok(at(w,h,.0001).every(s=>covered(s.corners,w,h)<1e-4),'in the picture '+w+'x'+h)
    // The frame begins at the right edge when a seventh of the way is done. By then the sill is joined to it.
    const size=Math.min(w*(w/h<1.12?.796:.401),h*.716),end=at(w,h,1)[0].corners[0]
    for(const arrive of [.146,.2,.6]){
      const [x,y]=at(w,h,arrive)[0].corners[0];assert.ok(Math.abs(x-end[0]-(1-arrive)*size)<.01&&Math.abs(y-end[1])<.01,'at '+arrive)
    }
  }
})
