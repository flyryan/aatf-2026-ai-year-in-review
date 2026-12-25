import assert from 'node:assert/strict'
import test from 'node:test'
import {browser,written} from './lib/graphics.mjs'
import {flight,moon} from '../src/october/moon.ts'
import {lights} from '../src/october/shutters.ts'

// The lights that circle the Moon, 16:19 to 16:28, draw their trails half behind it and half in front of it. The piece where
// a trail turns from one to the other was in neither half, and the trail had a gap in open sky.
browser(()=>[900,900])
globalThis.Path2D=class extends Path2D{
  pieces=[];moveTo(x,y){this.last=[x,y]}lineTo(x,y){this.pieces.push([...this.last,x,y].map(n=>n.toFixed(6)).join());this.last=[x,y]}
}
const luna={complete:true,width:900,height:900,naturalWidth:900,naturalHeight:900}
test('Each piece of a light\'s trail is drawn once, behind the Moon or in front of it',()=>{
  let turning=0
  for(let t=74.6;t<83;t+=1/12){
    const {c,marks}=written(1000,750);moon(c,{luna},t)
    const disc=marks.findIndex(m=>m.how==='drawImage'),seen=new Map()
    marks.forEach((m,at)=>{if(m.how==='stroke'&&m.color==='#f7a03013')for(const piece of m.at[0].pieces)seen.set(piece,[...seen.get(piece)??[],{front:at>disc,cap:m.cap}])})
    for(const i of lights.keys()){
      if(flight(i,t).close===1)continue
      const trail=Array.from({length:20},(_,j)=>flight(i,t-j*.031)),pieces=trail.slice(1).map((p,j)=>({
        front:p.near&&trail[j].near,id:[trail[j].u,trail[j].b,p.u,p.b].map(n=>n.toFixed(6)).join()}))
      const parted=pieces.some(p=>p.front)&&pieces.some(p=>!p.front)
      if(parted)turning++
      for(const {id,front} of pieces){
        const drawn=seen.get(id)??[],where=`light ${i} at ${t.toFixed(2)}`
        assert.equal(drawn.length,1,'once: '+where)
        if(disc>=0)assert.equal(drawn[0].front,front,'on its side of the Moon: '+where)
        assert.equal(drawn[0].cap,parted?'butt':'round','no round end where two halves meet: '+where)
      }
    }
  }
  assert.ok(turning>50,'trails that turn')
})
