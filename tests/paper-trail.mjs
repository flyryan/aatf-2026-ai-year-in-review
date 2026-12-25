import assert from 'node:assert/strict'
import test from 'node:test'
import {browser,written} from './lib/graphics.mjs'
import {library} from '../src/september/papers.ts'

// The golden trail of the papers, 13:51 to 13:55, bends so tightly beside the observatory that a line of 68 straight pieces
// shows its corners. The curve itself is made of two, and turns by 3 degrees where they meet.
browser(()=>[1600,900])
globalThis.Path2D=class extends Path2D{points=[];moveTo(...p){this.points.push(p)}lineTo(...p){this.points.push(p)}}
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
const corner=(a,b,c)=>{const d=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))*180/Math.PI}
test('The trail of the papers is a smooth curve',()=>{
  let seen=0
  for(let t=122.7;t<127;t+=.1){
    const {c,marks}=written(1920,1080);library(c,1920,1080,t,new Proxy({},{get:()=>picture}))
    for(const p of marks.filter(m=>m.how==='stroke'&&m.color==='#ffa73f'&&Math.abs(m.width-1.03)<1e-6).map(m=>m.at[0].points)){
      seen++
      const most=Math.max(...p.slice(1,-1).map((q,i)=>corner(p[i],q,p[i+2])))
      assert.ok(most<5,`a corner of ${most.toFixed(1)} degrees at ${t.toFixed(1)}`)
    }
  }
  assert.ok(seen>10,'the trail is drawn')
})
