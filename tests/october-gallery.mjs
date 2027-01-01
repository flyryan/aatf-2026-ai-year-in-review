import test from 'node:test'
import assert from 'node:assert/strict'
import {bays,crane,eaves,level,radius,step} from '../src/october/cupola.ts'
import {morning} from '../src/october/desks.ts'
import {hung,stacks} from '../src/october/stacks.ts'

// Canvases that only note which picture lies where, and how opaque.
globalThis.Path2D??=class{moveTo(){}lineTo(){}bezierCurveTo(){}quadraticCurveTo(){}ellipse(){}arc(){}rect(){}roundRect(){}addPath(){}closePath(){}}
const by=([A,B,C,D,E,F],[a,b,c,d,e,f])=>[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]
function paper(width,height){
  const canvas={width,height},laid=[],lights=[],kept=[]
  let now={m:[1,0,0,1,0,0],alpha:1,mode:'source-over'}
  const turn=m=>{now.m=by(now.m,m)}
  const own={canvas,save:()=>kept.push({...now}),restore:()=>{now=kept.pop()??now},
    transform:(...m)=>turn(m),translate:(x,y)=>turn([1,0,0,1,x,y]),scale:(x,y)=>turn([x,0,0,y,0,0]),rotate:a=>turn([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]),
    setTransform:(...m)=>{now.m=m.length>1?m:[1,0,0,1,0,0]},getTransform:()=>{const [a,b,c,d,e,f]=now.m;return {a,b,c,d,e,f}},
    drawImage(im,...v){
      const [x,y,w,h]=v.slice(-4),[a,b,c,d,e,f]=now.m
      laid.push({im,alpha:now.alpha,corners:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([x,y])=>[a*x+c*y+e,b*x+d*y+f])})
    },
    fillRect(){if(now.mode==='screen')lights.push([...now.m.slice(4),now.alpha])},measureText:()=>({width:9})}
  const c=new Proxy(own,{get:(o,k)=>k==='globalAlpha'?now.alpha:k==='globalCompositeOperation'?now.mode:k in o?o[k]:/^create/.test(k)?()=>({addColorStop(){},setTransform(){}}):()=>{},
    set:(o,k,v)=>{if(k==='globalAlpha')now.alpha=v;else if(k==='globalCompositeOperation')now.mode=v;return true}})
  canvas.getContext=()=>c
  return {c,laid,lights}
}
globalThis.document={createElement:()=>paper(1,1).c.canvas,fonts:{check:()=>true}}

const screens=[[320,780],[412,884],[740,822],[960,810],[1280,720],[1920,1080],[2060,768]],inner=radius-1.17
const art=new Proxy({},{get:(o,k)=>o[k]??={key:k,width:1000,height:750,naturalWidth:1000,naturalHeight:750}})
const books=im=>im.width%216===0&&im.width/216*388===im.height,rail=im=>im.width%216===0&&im.width/216*138===im.height
function shown([w,h],t){
  const {c,laid,lights}=paper(w,h)
  stacks(c,crane(w,h,t),t,art)
  return {books:laid.filter(p=>books(p.im)),rails:laid.filter(p=>rail(p.im)),lights}
}
// Every panel that can be seen, as the gallery hangs it.
function *panels([w,h],t){
  const cam=crane(w,h,t)
  for(const [r,up,down] of [[radius,0,-level],[inner,.98,-.43]])for(let j=0;j<6;j++)for(let i=0;i<bays;i++){
    const top=eaves-level*j+up,bottom=eaves-level*j+down,p=hung(cam,t,i,r,top,bottom),all=[p.A,p.B,p.D,p.E]
    if(all.some(q=>q.depth<.42)||['x','y'].some((k,n)=>all.every(q=>q[k]<0)||all.every(q=>q[k]>[w,h][n])))continue
    yield {...p,cam,i,r,top,bottom,id:[r,j,i].join()}
  }
}
const apart=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

test('when the people come into the library, every panel stays where it hung and keeps its light',()=>{
  for(const size of screens){
    const before=shown(size,morning-1e-6),after=shown(size,morning)
    for(const kind of ['books','rails']){
      assert.ok(before[kind].length>40)
      assert.equal(after[kind].length,before[kind].length)
      for(const a of before[kind]){
        const off=Math.min(...after[kind].map(b=>Math.max(...a.corners.map(([x,y],n)=>Math.hypot(x-b.corners[n][0],y-b.corners[n][1])))))
        assert.ok(off<.5,`${kind} moved by ${off.toFixed(2)} in ${size.join(' by ')}`)
      }
    }
    assert.equal(after.lights.length,before.lights.length)
    before.lights.forEach((l,i)=>l.forEach((n,k)=>assert.ok(Math.abs(n-after.lights[i][k])<.01)))
  }
})

test('two panels always meet at their post, and their halves along the diagonal',()=>{
  for(const size of screens)for(let t=morning;t<78;t+=.19){
    const all=new Map([...panels(size,t)].map(p=>[p.id,p]))
    for(const p of all.values()){
      const next=all.get(p.id.replace(/\d+$/,(p.i+1)%bays))
      for(const v of [0,.3,.7,1]){
        if(next)assert.ok(apart(p.at(1)(1,v),next.at(0)(0,v))<.01)
        assert.ok(apart(p.at(0)(v,1-v),p.at(1)(v,1-v))<.01)
      }
    }
  }
})

test('a panel turns little by little as we come closer, and near us it is straight from post to post',()=>{
  const size=[1920,1080],way=new Map,places=[[.5,.4],[.3,.6],[.7,.2],[.1,.1]]
  let whole=0,turning=0
  for(let n=0;n<16.5*60;n++){
    const t=morning+n/60
    for(const p of panels(size,t)){
      // The same point on a board between the two posts, and on a flat picture of it.
      const board=(u,v)=>{
        const [[x,z],[X,Z]]=[p.i-.5,p.i+.5].map(k=>[Math.sin(k*step)*p.r,Math.cos(k*step)*p.r])
        return p.cam.project(x+(X-x)*u,p.top+(p.bottom-p.top)*v,z+(Z-z)*u)
      }
      const flat=(u,v)=>({x:p.A.x+(p.B.x-p.A.x)*u+(p.E.x-p.A.x)*v,y:p.A.y+(p.B.y-p.A.y)*u+(p.E.y-p.A.y)*v})
      const old=way.get(p.id),now=places.map(([u,v])=>{
        const q=p.at(0)(u,v),far=apart(q,board(u,v)),near=apart(q,flat(u,v))
        assert.ok(far+near<apart(board(u,v),flat(u,v))+.01,'on the straight way from one to the other')
        return {q,way:far+near,share:near/(far+near||1)}
      })
      if(p.turned===2){whole++;assert.ok(now.every(({way,share})=>way*(1-share)<.01))}
      else assert.ok(Math.min(p.A.depth,p.B.depth,p.D.depth,p.E.depth)>1.1,'near and not turned at '+t.toFixed(2))
      if(p.turned&&p.turned<2)turning++
      if(old?.n===n-1)now.forEach(({q,way,share},k)=>{
        if(q.x<0||q.x>size[0]||q.y<0||q.y>size[1])return
        const d=Math.abs(share-old.now[k].share)*way
        assert.ok(d<3,`${p.id} jumps by ${d.toFixed(1)} at ${t.toFixed(2)}`)
      })
      way.set(p.id,{n,now})
    }
  }
  assert.ok(whole>1000&&turning>1000)
})

// The night was a second layer on the rail, twice as dark wherever two pieces overlap.
test('the rail is laid once, with the night already in its painting',()=>{
  for(const t of [morning+1,67.2,67.5,69]){
    const {rails}=shown([1920,1080],t)
    assert.ok(rails.length>20)
    assert.ok(rails.every(p=>p.alpha===1))
  }
})
