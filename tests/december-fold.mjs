import test from 'node:test'
import assert from 'node:assert/strict'
import {parts,point,nose,edge,foldProgress} from '../src/december/fold.ts'
import {pile} from '../src/december/invitation.ts'
import {cameraDistance} from '../src/december/space.ts'
import {underReview} from '../src/december/arches.ts'

test('the manuscript reaches the reported page count before the review label arrives',()=>{
  assert.equal(underReview(.5),0)
  assert.equal(underReview(5.12),896)
  for(let i=1;i<=384;i++)assert.ok(underReview(i/60)>=underReview((i-1)/60))
})
const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
test('the invitation partitions into one sheet without tearing at a fold',()=>{
  let area=0
  for(const f of parts){
    f.uv.forEach(([x,y],i)=>{
      const [u,v]=f.uv[(i+1)%f.uv.length]
      area+=(x*v-u*y)/2
    })
  }
  assert.ok(Math.abs(area-4*nose*edge)<1e-5)
  for(let k=0;k<=190;k++){
    const p=foldProgress(k/60),joins=new Map()
    for(const f of parts){
      for(const [i,uv] of f.uv.entries()){
        const key=uv.map(x=>Math.round(x*1e5)).join(',')
        const pos=point(f,uv,p)
        if(joins.has(key))assert.ok(length(joins.get(key),pos)<1e-5)
        joins.set(key,pos)
        const end=f.uv[(i+1)%f.uv.length]
        assert.ok(Math.abs(length(uv,end)-length(pos,point(f,end,p)))<1e-6)
        if(Math.abs(uv[0]-nose)<1e-6&&Math.abs(uv[1])<1e-6)assert.ok(length(pos,[nose,0,0])<1e-5)
      }
    }
  }
})
test('the folded dart has a keel below two symmetric wings and its nose points right',()=>{
  const points=parts.flatMap(f=>f.uv.map(v=>point(f,v)))
  const wing=points.filter(p=>p[0]<-300&&Math.abs(p[1])>80)
  assert.equal(wing.length,2)
  assert.ok(Math.abs(wing[0][1]+wing[1][1])<1e-6)
  assert.ok(wing[0][2]>90)
  assert.ok(points.every(p=>p[0]<=300.0001))
})
// What a reader sees at a point is the panel nearest to them. Panels that lie
// flat on one another count in the order the sheet was folded.
const inside=(poly,x,y)=>{
  let way=0
  return poly.every(([a,b],i)=>{
    const [m,n]=poly[(i+1)%poly.length],k=(m-a)*(y-b)-(n-b)*(x-a)
    if(Math.abs(k)<1e-6||way&&Math.sign(k)!==way)return false
    way=Math.sign(k);return true
  })
}
test('no panel of the paper plane is painted over one that lies in front of it',()=>{
  const depth=(f,x,y)=>{
    let best=0,normal
    for(let i=1;i<f.world.length;i++)for(let j=i+1;j<f.world.length;j++){
      const [a,b,c]=f.world[i].map((q,k)=>q-f.world[0][k]),[u,v,w]=f.world[j].map((q,k)=>q-f.world[0][k])
      const n=[b*w-c*v,c*u-a*w,a*v-b*u],size=Math.hypot(...n)
      if(size>best){best=size;normal=n.map(q=>q/size)}
    }
    const [a,b,c]=normal,[p,q,r]=f.world[0],along=a*x+b*y-c*cameraDistance
    return cameraDistance-(a*p+b*q+c*(r-cameraDistance))/along*cameraDistance
  }
  for(let i=0;i<=300;i++){
    const t=i/60,drawn=pile(t,-.07)
    for(let x=-410;x<410;x+=12)for(let y=-410;y<410;y+=12){
      const here=drawn.filter(f=>inside(f.dest,x+.37,y+.21)),top=here.at(-1)
      for(const f of here.slice(0,-1)){
        const gap=depth(f,x+.37,y+.21)-depth(top,x+.37,y+.21)
        assert.ok(!(gap>.02),`${t.toFixed(3)} s: panel ${f.index} is hidden by ${top.index}`)
        if(Math.abs(gap)<=.02&&f.panel===top.panel)assert.ok((top.layer-f.layer)*(top.above?1:-1)>0,`${t.toFixed(3)} s: layer ${f.layer} lies under ${top.layer}`)
      }
    }
  }
})
