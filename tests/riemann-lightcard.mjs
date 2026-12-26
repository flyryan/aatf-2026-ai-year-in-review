import test from 'node:test'
import assert from 'node:assert/strict'
import {widths} from '../src/riemann/lightcard.ts'
import {corners} from '../src/riemann/light.ts'

// With a card, the four-pointed stars of the cathedral are worked out from a list of widths, and
// without one they are drawn as a path. Both must have the same outline.
test('the list of widths is the outline of the star that is drawn without a card',()=>{
  const list=widths(),n=list.length,edge=[]
  for(let i=2,x=corners[0],y=corners[1];i<corners.length;i+=6){
    const [a,b,c,d,e,f]=corners.slice(i,i+6)
    for(let k=0;k<2000;k++){const s=k/2000,q=1-s;edge.push([q**3*x+3*q*q*s*a+3*q*s*s*c+s**3*e,q**3*y+3*q*q*s*b+3*q*s*s*d+s**3*f])}
    x=e;y=f
  }
  // As the card reads it: between two entries it takes the way in between.
  const at=h=>{const u=Math.min(n-1,Math.max(0,h*n-.5)),i=Math.floor(u);return list[i]+(list[Math.min(n-1,i+1)]-list[i])*(u-i)}
  let most=0,far=0
  for(const [x,y] of edge){
    const off=Math.abs(Math.abs(x)-at(Math.abs(y)))
    most=Math.max(most,off);if(Math.abs(y)>.01)far=Math.max(far,off)
  }
  // The largest star is 31.4 pixels from its middle to its tip on the sheet of the lights.
  assert.ok(most*31.4<.7,'off by '+most*31.4+' pixels at the ends of its arms')
  assert.ok(far*31.4<.02,'off by '+far*31.4+' pixels elsewhere')
  for(let i=1;i<n;i++)assert.ok(list[i]<list[i-1])
  let area=0
  for(let i=0;i<edge.length;i++){const [x,y]=edge[i],[X,Y]=edge[(i+1)%edge.length];area+=(x*Y-X*y)/2}
  assert.ok(Math.abs(4*list.reduce((s,w)=>s+w,0)/n/Math.abs(area)-1)<.002)
})
