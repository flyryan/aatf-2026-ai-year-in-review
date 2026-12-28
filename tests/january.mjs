import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {routes,flockSize,jamb,Squadron} from '../src/january/planes.ts'
import {grain} from '../src/january/coast.ts'
import {camera} from '../src/january/lens.ts'
import {origin} from '../src/january/glider.ts'
import {captions} from '../src/january/captions.ts'

test('January follows the approved opening and keeps its two dates for the proof',()=>{
  const january=JSON.parse(readFileSync('research/outline/01.json','utf8'))
  const shots=january.beats.filter(s=>s.film).sort((a,b)=>a.film.order-b.film.order)
  assert.deepEqual(shots.map(s=>s.refs[0]),['s3','m3','m4','a3'])
  assert.deepEqual(shots.map(s=>s.film.seconds),[11,9,10,10])
  assert.equal(january.seconds,40)
  const page=readFileSync('january.html','utf8')
  for(const t of [0,52,63,72,82])assert.ok(page.includes('data-jump="'+t+'"'))
  assert.ok(page.includes('Jan 6 &amp; 12')||page.includes('Jan 6 & 12'))
  assert.ok(page.includes('December 8, 2025'))
  assert.equal((page.match(/<details>/g)||[]).length,21)
  const score=readFileSync('tools/january-score.py','utf8')
  const rustles=[...score.matchAll(/o\.paper\(([\d.]+)/g)].map(m=>Number(m[1]))
  assert.ok(rustles.every(t=>(t>=52&&t<53)||(t>=57.4&&t<58.6)))
})

test('100 gliders keep their wings through steep turns and two return to the desk',()=>{
  assert.equal(flockSize,100)
  for(const [width,height] of [[1000,562.5],[560,562.5],[492,1096],[780,562.5],[1000,419]]){
    const paths=routes(width,height,width/height<1.12)
    assert.equal(new Set(paths.flock.map(g=>g.id)).size,100)
    assert.deepEqual(paths.returns.map(g=>g.id),[1,0])
    for(const glider of [...paths.flock,...paths.returns]){
      let previous=glider.pose(glider.start)
      for(let step=1;step<=(glider.end-glider.start)*60;step++){
        const t=glider.start+step/60
        const p=glider.pose(t)
        const rate=previous.orientation.angleTo(p.orientation)*180/Math.PI
        assert.ok(rate<13,'sudden roll at '+t+' on plane '+glider.id+' ('+width+')')
        assert.ok(p.position.z<0&&Number.isFinite(origin(p).len))
        const heading=new Vector3(1,0,0).applyQuaternion(p.orientation)
        const stepVector=p.position.clone().sub(previous.position)
        assert.ok(stepVector.dot(heading)>=-.1,'plane flying backwards at '+t)
        previous=p
      }
    }
    const [map,sketch]=paths.returns
    const a=origin(map.pose(6.1)), b=origin(sketch.pose(6.5))
    assert.ok(Math.hypot(a.x-437,a.y-481)<1)
    assert.ok(Math.hypot(b.x-528,b.y-485)<1)
  }
})

test('the windmill shot keeps the sketch registered and follows one smooth path',()=>{
  for(const [w,h] of [[1920,1080],[390,844],[1024,768],[2400,1000]]){
    const home=camera(w,h,0), bloom=camera(w,h,2.4)
    assert.deepEqual(home.p(.7,4,30),bloom.p(.7,4,30))
    let last=home
    for(let i=1;i<=600;i++){
      const now=camera(w,h,i/60)
      assert.ok(now.z>=last.z&&now.z-last.z<.05)
      assert.ok(Math.abs(now.x-last.x)<.012)
      last=now
    }
    assert.ok(last.size(14)/home.size(14)>last.size(30)/home.size(30))
    assert.ok(last.z>10)
  }
})

test('The dark field behind the Kimi line leaves with its words',()=>{
  // How solid the words are and how solid the field behind them is.
  const look=(w,h,t)=>{
    let field=0,words=0
    const stack=[],gradient=()=>({addColorStop(){}})
    const c=new Proxy({globalAlpha:1},{
      get(o,k){
        if(k==='save')return()=>stack.push(o.globalAlpha)
        if(k==='restore')return()=>{o.globalAlpha=stack.pop()}
        if(k==='measureText')return s=>({width:s.length*20})
        if(k==='fillText')return()=>{words=Math.max(words,o.globalAlpha)}
        if(k==='fillRect')return()=>{field=Math.max(field,o.globalAlpha)}
        if(k==='createRadialGradient'||k==='createLinearGradient')return gradient
        return k in o?o[k]:()=>{}
      },
      set(o,k,v){o[k]=v;return true}
    })
    captions(c,w,h,t,false,true)
    return {field,words}
  }
  for(const [w,h] of [[1920,1080],[1408,652],[1024,768],[720,1280]]){
    const shape=w+'x'+h
    let last=look(w,h,63).field
    // It is there from the first frame after the cut, before the words.
    assert.equal(last,1,shape)
    for(let i=1;i<19*60;i++){
      const t=63+i/60,{field,words}=look(w,h,t)
      assert.ok(field>=words-.001,`${shape}: words without a field at ${t.toFixed(2)}`)
      assert.ok(Math.abs(field-last)<.06,`${shape}: the field jumps at ${t.toFixed(2)}`)
      if(t>=70.23&&t<72.3)assert.equal(field,0,`${shape}: an empty field at ${t.toFixed(2)}`)
      last=field
    }
  }
})

test('The planes leave behind the frame of the window',()=>{
  // Everything that crosses the end of the sky is out there, further away than the desk.
  for(const [width,height] of [[1000,562.5],[798,562.5],[492,670],[492,1096]]){
    const {flock,returns}=routes(width,height,width/height<1.12)
    for(const glider of [...flock,...returns])for(let t=glider.start;t<glider.end;t+=1/60){
      const p=glider.pose(t),{x,len}=origin(p)
      if(x+len*.6>jamb)assert.ok(-p.position.z>850,'plane '+glider.id+' at '+t.toFixed(2)+' would be cut off inside the room')
    }
  }
  // And every plane is painted inside that clip.
  globalThis.Path2D=class{corners=0;moveTo(){}lineTo(){this.corners++}closePath(){}ellipse(){}arc(){}}
  const stack=[],gradient=()=>({addColorStop(){}})
  let clip=1e9,rect,painted=0
  const c=new Proxy({globalAlpha:1},{
    get(o,k){
      if(k==='save')return()=>stack.push([o.globalAlpha,clip])
      if(k==='restore')return()=>{[o.globalAlpha,clip]=stack.pop()}
      if(k==='rect')return(x,y,w)=>{rect=x+w}
      if(k==='clip')return()=>{clip=Math.min(clip,rect)}
      if(k==='fill')return path=>{if(path?.corners){painted++;assert.equal(clip,jamb)}}
      if(/^create.*Gradient$/.test(k))return gradient
      return k in o?o[k]:()=>{}
    },
    set(o,k,v){o[k]=v;return true}
  })
  const planes=Object.assign(Object.create(Squadron.prototype),{layout:'',paper:{draw(){}}})
  planes.prepare(1000,562.5,false)
  planes.draw(c,4.5,undefined,500,281,1000,562.5,false)
  assert.ok(painted>200)
  assert.equal(clip,1e9)
})

test('The paper of the sketch has the same tooth from top to bottom',()=>{
  for(const [w,h] of [[1600,900],[1600,1128],[1174,1600],[739,1600]]){
    for(let y=0;y<h;y+=20){
      let sum=0
      for(let i=y*w;i<(y+4)*w;i++){const n=grain(i);assert.ok(n>=0&&n<7);sum+=n}
      assert.ok(Math.abs(sum/(4*w)-3)<.35,w+'x'+h+' row '+y+': '+(sum/(4*w)).toFixed(2))
    }
  }
})
