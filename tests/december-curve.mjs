import test from 'node:test'
import assert from 'node:assert/strict'
import {step,labels,where,found,count} from '../src/december/donut.ts'
import {closing,half} from '../src/december/arches.ts'
import {focus} from '../src/december/stage.ts'
import {at} from '../src/december/timing.ts'

// Work in exact fractions on y² + y = x³ − x, starting from P = (0, 0).
const gcd=(a,b)=>b?gcd(b,a%b):a<0n?-a:a
const q=(n,d=1n)=>{const g=gcd(n,d)||1n;return d<0n?[-n/g,-d/g]:[n/g,d/g]}
const sub=([a,b],[c,d])=>q(a*d-c*b,b*d),mul=([a,b],[c,d])=>q(a*c,b*d),div=([a,b],[c,d])=>q(a*d,b*c)
const one=[1n,1n],zero=[0n,1n]
function add([x,y],[u,v]){
  const same=x[0]===u[0]&&x[1]===u[1]
  const m=same?div(sub(mul([3n,1n],mul(x,x)),one),sub(mul([2n,1n],y),[-1n,1n])):div(sub(v,y),sub(u,x))
  const r=sub(sub(mul(m,m),x),u)
  return [r,sub(sub(mul(m,sub(x,r)),y),one)]
}
const P=[zero,zero],multiples=[P]
while(multiples.length<12)multiples.push(add(multiples.at(-1),P))

test('the labels are the first six multiples of (0, 0) on the curve',()=>{
  const small={'¼':'1/4','⅝':'5/8'}
  const read=s=>{const t=s.replace('−','-').replace(/[¼⅝]/,c=>small[c]);const [n,d='1']=t.split('/');return [BigInt(n),BigInt(d)]}
  for(const [i,label] of labels.entries())
    assert.deepEqual(label.slice(1,-1).split(', ').map(read),multiples[i],label)
})
test('successive multiples change rings and turn by the same measured angle',()=>{
  // The compact ring holds x between the two smaller roots of 4x³ − 4x + 1.
  const root=(a,b)=>{const f=x=>4*x**3-4*x+1;for(let i=0;i<80;i++){const m=(a+b)/2;f(a)*f(m)<=0?b=m:a=m}return a}
  const roots=[root(-2,-1),root(0,.4),root(.6,1)]
  const value=([n,d])=>Number(n)/Number(d)
  for(const [i,[x]] of multiples.entries())assert.equal(value(x)<=roots[1],i%2===0,String(i))
  // Measure an even multiple on the open ring with the invariant differential.
  const [e3,e2,e1]=roots
  const agm=(a,b)=>{for(let i=0;i<40;i++)[a,b]=[(a+b)/2,Math.sqrt(a*b)];return a}
  const period=Math.PI/agm(Math.sqrt(e1-e3),Math.sqrt(e1-e2))
  const f=x=>4*x**3-4*x+1
  const turnOf=(x,y)=>{
    // dx / (2y + 1), with x = X + s² to remove the infinite range.
    let sum=0;const n=20000
    for(let i=0;i<n;i++){const u=(i+.5)/n,s=u/(1-u),X=x+s*s;sum+=2*s/Math.sqrt(f(X))/(1-u)**2/n}
    const z=sum/period
    return y>-.5?1-z:z
  }
  const z=turnOf(value(multiples[1][0]),value(multiples[1][1]))
  const want=(2*step)%1
  assert.ok(Math.min(Math.abs(z-want),Math.abs(1-z-want))<1e-3,z+' '+want)
})
test('all the points light in order before the arches rise',()=>{
  for(let n=1;n<count;n++)assert.ok(found(n)>found(n-1))
  assert.ok(where(0,0).at.every(Number.isFinite))
})
test('all seven arches stay in the picture for as long as the sentence about them',()=>{
  const from=at.bsd+6.4,to=at.wedding-.09
  for(const [w,h] of [[1920,1080],[1440,1080],[1080,1920],[2340,1080],[1194,834],[834,1194],[390,844]]){
    const s={...focus(w,h),w}
    for(let t=from;t<=to;t+=1/60){
      const {z,dx}=closing(s,t-at.bsd)
      const [left,right]=[-half,half].map(x=>s.x+s.k*(dx+z*x))
      assert.ok(right<w-3&&(!s.tall||left>3),[w,h,(t-at.bsd).toFixed(2),left,right].join())
    }
    // It still comes closer.
    assert.ok(closing(s,12.3).z>closing(s,8.8).z*1.03,w+'x'+h)
  }
})
