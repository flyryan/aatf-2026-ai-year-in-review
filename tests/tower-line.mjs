import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// The city of offices, 28:44. A graphics card lays the towers down in several passes, and from 28:44 to 28:49 their edges
// showed as thin lines in the sky. So the two empty points that make a pass cover the picture have to come behind every tower.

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
const {agents,towers,cityView}=await import('../src/december/windows.ts')
hooks.deregister()
const picture={complete:true,width:1600,height:900,naturalWidth:1600,naturalHeight:900}
// The next thing on the picture is the pair of points, in opposite corners, with nothing in them and under no clip.
const covered=(drawn,i,w,h)=>assert.deepEqual(drawn.slice(i+1,i+3).map(d=>[d.how,...d.at,d.clips,d.mode,d.color]),
  [['fillRect',0,0,1,1,0,'lighter','#00000001'],['fillRect',w-1,h-1,1,1,0,'lighter','#00000001']])

test('Behind every tower in the picture, the next drawing reaches across the picture',()=>{
  for(const [w,h] of [[1920,1080],[1688,780],[780,1688]])for(const t of [1,3,5,7]){
    const {c,drawn}=canvas(w,h);agents({c,w,h,k:1,x:w/2,y:h/2,t,a:{sidereal:picture}})
    const pairs=drawn.flatMap((d,i)=>d.how==='fillRect'&&d.at.join()==='0,0,1,1'?[i]:[])
    const v=cityView(w,h,t),there=towers.filter(r=>{const x=v.origin(r)[0]+r.x*v.factor,wide=232*r.d*v.factor;return x+wide>=0&&x-wide<=w})
    assert.ok(there.length>3,'towers are there');assert.equal(pairs.length,there.length)
    for(const [n,i] of pairs.entries()){covered(drawn,i-1,w,h);assert.ok(i-(n?pairs[n-1]+2:0)>3,'a tower stands between two pairs')}
  }
})
