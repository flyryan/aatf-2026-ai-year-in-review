import assert from 'node:assert/strict'
import test from 'node:test'
import {browser,written} from './lib/graphics.mjs'
import {ceremony} from '../src/december/ceremony.ts'

// The round island of December's wedding, 29:33 to 29:38, comes close enough that a rim of 60 straight pieces shows its
// corners. Each corner may turn by a few degrees at most, however flat the view on it is.
browser(()=>[1600,900])
globalThis.Path2D=class extends Path2D{points=[];moveTo(...p){this.points.push(p)}lineTo(...p){this.points.push(p)}}
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
const corner=(a,b,c)=>{const d=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);return Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))*180/Math.PI}
test('The rim of the island is round, also close up',()=>{
  for(let t=0;t<=4.6;t+=.1){
    const {c,marks}=written(1920,1080);ceremony(c,new Proxy({},{get:()=>picture}),t)
    // The floor with its bright edge, the wooden rim under it and the four steps of the rock.
    const rims=[...new Set(marks.filter(m=>m.how==='stroke'&&m.at[0]?.points?.length>=48).map(m=>m.at[0].points))].slice(0,6)
    assert.equal(rims.length,6,'six rims at '+t.toFixed(1))
    for(const p of rims){
      const most=Math.max(...p.map((q,i)=>corner(p.at(i-1),q,p[(i+1)%p.length])))
      assert.ok(most<5,`a corner of ${most.toFixed(1)} degrees at ${t.toFixed(1)}`)
    }
  }
})
