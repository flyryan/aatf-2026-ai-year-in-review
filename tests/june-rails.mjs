import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import {brassAt,depth,frontAt,gauge,project,tipAt,trackAt,yard,yardCamera} from '../src/june/yard.ts'
import {bottom} from '../src/june/camera.ts'
import {cels} from '../src/june/art.ts'
import {yardCues} from '../src/june/timing.ts'

const {data,info:{width,height}}=await sharp('public/june/yard.webp').removeAlpha().raw().toBuffer({resolveWithObject:true})
// The plate lies 150 below the top of the picture. Brass is warm and light.
function warmth(x,z){
  const [u,v]=project(x,0,z),i=(Math.round(v-150)*width+Math.round(u))*3
  return u<4||u>width-5||v<150||v>height+146?NaN:data[i]+.6*data[i+1]-.9*data[i+2]
}
const mean=list=>list.reduce((a,b)=>a+b,0)/list.length

test('The new rails are uncovered exactly where the brass rails are painted',()=>{
  let seen=0
  for(let i=-3;i<=8;i++)for(const side of [-1,1])for(let z=14;z<76;z*=1.16){
    if(depth(trackAt(i),z)<9)continue
    // Average a short piece, so a sleeper or a highlight doesn't decide.
    const at=off=>mean(Array.from({length:15},(_,k)=>{const s=z*(1+(k-7)*.007);return warmth(brassAt(i,side,s)+off,s)}))
    const head=at(-.03),left=at(-.34),right=at(.19)
    if([head,left,right].some(Number.isNaN))continue
    seen++
    assert.ok(head>left+10&&head>right+30,`track ${i} ${side} at ${z.toFixed(0)} m: ${left|0} ${head|0} ${right|0}`)
  }
  assert.ok(seen>150,seen)
})

test('A painted rail strays no more than half a metre and never jumps along the way',()=>{
  for(let i=-6;i<=13;i++)for(const side of [-1,1]){
    let last=brassAt(i,side,4)
    for(let z=4;z<120;z+=.25){
      const x=brassAt(i,side,z)
      assert.ok(Math.abs(x-trackAt(i)-side*gauge/2)<.5)
      assert.ok(Math.abs(x-last)<.02,i+' at '+z);last=x
    }
  }
})

test('The new rails always reach ahead of the finished track',()=>{
  for(let t=yardCues.from;t<yardCues.steam;t+=1/60)for(let i=-6;i<=13;i++){
    const ahead=frontAt(trackAt(i),t)-tipAt(i,t)
    assert.ok(ahead>6&&ahead<=9.5)
  }
})

test('Iron that has turned to brass stays brass for as long as it is in the picture',()=>{
  // Record the outlines through which the brass plate is uncovered.
  let path=[],clip,rails=[]
  const context=canvas=>new Proxy({canvas,globalAlpha:1,beginPath(){path=[]},moveTo(...p){path.push([p])},lineTo(...p){path.at(-1)?.push(p)},
    clip(){clip=path},restore(){clip=undefined},drawImage(im){if(im.name==='yard'&&clip)rails=clip}},
    {get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}})})
  const inside=([x,y],outline)=>outline.reduce((odd,[a,b],k)=>{
    const [p,q]=outline.at(k-1)
    return b>y!==q>y&&x<(p-a)*(y-b)/(q-b)+a?!odd:odd
  },false)
  const before=[globalThis.document,globalThis.Path2D]
  globalThis.document={createElement(){const el={};const c=context(el);el.getContext=()=>c;return el}}
  globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
  try{
    const art=Object.fromEntries(cels.map(name=>[name,{name,width:1062,height:887}]))
    for(const [w,h] of [[390,844],[1920,1080],[1024,768]]){
      const brass=new Set()
      let early=0
      for(let t=yardCues.from;t<yardCues.steam;t+=1/30){
        rails=[];yard(context({width:w,height:h}),w,h,t,false,art)
        const f=yardCamera(w,h,t)
        for(let i=-3;i<=8;i++)for(const side of [-1,1])for(let z=4;z<60;z+=1.5){
          const x=trackAt(i),p=project(brassAt(i,side,z),0,z)
          if(depth(x,z)<5||p[0]<f.left||p[0]>f.left+f.width||p[1]>bottom(f))continue
          const key=i+' '+side+' '+z,laid=z>frontAt(x,t)+2.6,ahead=rails.some(r=>inside(p,r))
          if(laid||ahead)brass.add(key)
          else assert.ok(!brass.has(key),`${w}x${h} at ${t.toFixed(2)}: track ${key}`)
          early+=Number(ahead&&!laid)
        }
      }
      assert.ok(early>1000,w+'x'+h+': '+early)
    }
  }finally{[globalThis.document,globalThis.Path2D]=before}
})
