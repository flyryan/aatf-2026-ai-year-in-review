import assert from 'node:assert/strict'
import test from 'node:test'
import {browser,written} from './lib/graphics.mjs'
import {express} from '../src/july/express.ts'

// The bridge under July's train, 8:49 to 9:04, is the same piece again and again, and an arch lies half on one piece and
// half on the next. Its light edge was broken at the crown: the next piece's stone covered the end of it, and the halves
// ended at different heights.
browser(()=>[1600,900])
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
const art=new Proxy({},{get:()=>picture})
const light='#977663',dark='#191e30'
const at=([a,b,c,d,e,f],[x,y])=>[a*x+c*y+e,b*x+d*y+f]
// The first and the last two points of each line of a path: where it starts and ends, and which way it goes there.
const lines=mark=>mark.at[0].d.split('M').filter(Boolean).map(d=>{
  const n=d.match(/-?[\d.]+/g).map(Number),p=[];for(let i=0;i<n.length;i+=2)p.push(at(mark.m,[n[i],n[i+1]]))
  return {from:p.slice(0,2),to:p.slice(-2).reverse()}
})
test('The edges of an arch meet at its crown, level and on top of the stone',()=>{
  for(const [w,h] of [[1280,720],[1920,1080],[2560,1440],[1688,780],[780,1688],[1080,1920]])for(const t of [1.2,2,3.4,5,8,12]){
    const {c,marks}=written(w,h);express(c,w,h,t,art)
    for(const [color,width] of [[light,2.7],[dark,9]]){
      const edges=marks.filter(m=>m.how==='stroke'&&m.color===color&&m.width===width&&m.at[0].d?.startsWith('M0 '))
      assert.ok(edges.length>2,'arches across the picture')
      for(let i=1;i<edges.length;i++){
        const [,right]=lines(edges[i-1]),[left]=lines(edges[i]),where=`${color} at ${t} in ${w}x${h}`
        for(const k of [0,1])assert.ok(Math.abs(right.to[0][k]-left.from[0][k])<.01,'one crown: '+where)
        assert.ok(Math.abs(right.to[1][1]-right.to[0][1])<.01&&Math.abs(left.from[1][1]-left.from[0][1])<.01,'level: '+where)
      }
      // Nothing of the bridge that is painted later may lie on it: no stone on either edge, no dark band on the light one.
      const later=marks.slice(marks.indexOf(edges[0])+1)
      assert.ok(!later.some(m=>m.at[0]?.d?.includes('V2000')),'the stone comes first')
      if(color===light)assert.ok(!later.some(m=>m.color===dark&&m.width===9),'the dark band comes before the light edge')
    }
  }
})
