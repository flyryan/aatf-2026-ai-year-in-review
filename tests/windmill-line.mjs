import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// The last roll of the marble run lights the windmill, 21:37 to 21:42. A graphics card lays the board and the lights down in
// several passes, and their edges showed as thin lines across the mill, the grass and the frame. So the two empty points
// that make a pass cover the picture have to come behind the tabletop, the wheels, the bells, the windmill, the board, the lit windows, the light on the axle and the one on the
// tip of the sail.

// A canvas that draws nothing and writes down, in order, what lands on it and whether a clip is on.
function canvas(width=1,height=1){
  const drawn=[],kept=[];let clips=0
  const c=new Proxy({globalAlpha:1,save(){kept.push(clips)},restore(){clips=kept.pop()??0},clip(){clips++},
    getImageData:()=>({data:new Uint8ClampedArray(4)}),measureText:()=>({width:10})},{
    get:(o,k)=>k in o?o[k]:/^create/.test(k)?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true}})
  const el={width,height,getContext:()=>c};c.canvas=el
  for(const how of ['drawImage','fillRect','fill','stroke'])c[how]=(...at)=>{drawn.push({how,at,clips,mode:c.globalCompositeOperation,color:c.fillStyle})}
  return {c,drawn}
}
globalThis.Path2D=class{constructor(){for(const k of ['moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','ellipse','arc','rect','roundRect','addPath'])this[k]=()=>{}}}
globalThis.document={createElement:()=>canvas().c.canvas,querySelector:()=>null}
const hooks=registerHooks({load:(url,context,next)=>/\/src\/.*\.ts$/.test(url)?{format:'module',shortCircuit:true,
  source:stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})}:next(url,context)})
const {mill}=await import('../src/november/crossing/mill.ts'),{position}=await import('../src/windmill/film.ts'),{hit}=await import('../src/november/crossing/timing.ts')
hooks.deregister()
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900},art={board:picture,plaster:picture}
// The next thing on the picture is the pair of points, in opposite corners, with nothing in them and under no clip.
const covered=(drawn,i,w,h)=>assert.deepEqual(drawn.slice(i+1,i+3).map(d=>[d.how,...d.at,d.clips,d.mode,d.color]),
  [['fillRect',0,0,1,1,0,'lighter','#00000001'],['fillRect',w-1,h-1,1,1,0,'lighter','#00000001']])

test('Behind the board and each light on the mill, the next drawing reaches across the picture',()=>{
  for(const [w,h] of [[1920,1080],[2560,1440],[1688,780],[780,1688]])for(const after of [.3,.6,1,3,4.9]){
    const t=hit.land+after,age=position('november',t).finish;assert.ok(age>0,'the mill is lit')
    const {c,drawn}=canvas(w,h);mill(c,w,h,t,art,false)
    const pairs=drawn.flatMap((d,i)=>d.how==='fillRect'&&d.at.join()==='0,0,1,1'?[i]:[])
    // One more while the light is drawn back into the axle, and one at the very end.
    assert.equal(pairs.length,age>4.704?10:9,'at '+after)
    for(const i of pairs)covered(drawn,i-1,w,h)
    assert.ok(drawn.slice(0,pairs[0]).some(d=>d.how==='drawImage'),'the board comes first')
  }
})
