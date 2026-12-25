import test from 'node:test'
import assert from 'node:assert/strict'

// Notes the loops of November's calendar as they are asked for, with the clip in force.
class Path{
  constructor(){this.loop=undefined;this.first=undefined}
  moveTo(x,y){this.first??=[x,y]}
  bezierCurveTo(a,b,c,d,x,y){if(this.first&&Math.abs(d+37)<1e-9)this.loop={foot:this.first[1],top:-30,x}}
}
for(const k of ['lineTo','ellipse','rect','roundRect','closePath','quadraticCurveTo','arc'])Path.prototype[k]=()=>{}
globalThis.Path2D=Path
const none=()=>{},shade={addColorStop:none}
function canvas(){
  let clip=[-1e9,1e9],box=clip,kept=[]
  const loops=[]
  const c={canvas:{width:1372,height:1112},loops,save(){kept.push(clip)},restore(){clip=kept.pop()},
    rect(x,y,w,h){box=[y,y+h]},clip(p){if(!p)clip=[Math.max(clip[0],box[0]),Math.min(clip[1],box[1])]},
    createLinearGradient:()=>shade,createRadialGradient:()=>shade,createPattern:()=>shade,measureText:()=>({width:1}),
    stroke(p){
      if(!p?.loop||c.lineWidth!==9)return
      const a=Math.max(p.loop.top,clip[0]),e=Math.min(p.loop.foot,clip[1])
      if(e>a)loops.push([a,e])
    }}
  return new Proxy(c,{get:(o,k)=>k in o?o[k]:none,set:(o,k,v)=>(o[k]=v,true)})
}
globalThis.document={createElement:()=>{const c=canvas();return {getContext:()=>c,width:1372,height:1112}}}
const {dates,turnAt,turnRows,backAt}=await import('../src/november/finale/calendar.ts')
const picture={width:1376,height:768,naturalWidth:1376,naturalHeight:768}
const look=t=>{const c=canvas();dates(c,1920,1080,t,new Proxy({},{get:()=>picture}));return c.loops}

test('a leaf of November’s calendar that comes up covers the loops above it',()=>{
  for(const [from,to] of [[328.83,329.39],[330.43,330.99]])for(let t=from;t<to;t+=1/60){
    const {u}=turnAt(t),rows=turnRows(u),loops=look(t)
    // Row 7 lies just past the holes. Behind the board (z below 0) it hides nothing.
    if(rows[7].z<0){assert.equal(loops.length,10);continue}
    const y=rows.slice(7).map(r=>r.y),top=Math.min(...y),end=Math.max(...y)
    for(const [a,b] of loops)assert.ok(Math.min(b,end)-Math.max(a,top)<.01,`at ${t.toFixed(3)} a loop lies on the leaf`)
  }
  for(const t of [328.6,329.6,331.5])assert.deepEqual(look(t),Array(10).fill([-30,18]))
})

test('the head of a month shows through the back of its leaf over the whole width, and ends softly',()=>{
  const rgb=s=>s[0]==='#'?[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)):s.match(/\d+/g).map(Number)
  const plain=backAt(0,.5).map(rgb)
  for(const [month,head] of [[0,[129,40,37]],[1,[51,80,99]]]){
    // The same share of the head's colour in every stop, left to right.
    for(const [j,stop] of backAt(month,.1).map(rgb).entries())
      for(const i of [0,1,2])assert.ok(Math.abs(stop[i]-(plain[j][i]+.24*(head[i]-plain[j][i])))<=.51)
    for(let i=0;i<143;i++){
      const [a,b]=[i,i+1].map(i=>backAt(month,i/144).map(rgb))
      assert.ok(a.every((stop,j)=>stop.every((v,k)=>Math.abs(v-b[j][k])<20)),'a hard edge at row '+i)
    }
    assert.deepEqual(backAt(month,.3),backAt(month,.9))
  }
})
