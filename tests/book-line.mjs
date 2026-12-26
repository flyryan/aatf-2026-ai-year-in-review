import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {registerHooks,stripTypeScriptTypes} from 'node:module'

// Last year's book on the desk, 0:27. A graphics card lays the shadow of the book and the shade along its spine down in
// passes of their own, and their edges showed as thin lines on the wood above the page and on the paper. So the two empty
// points that make a pass cover the picture have to come behind both.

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
const {Paper}=await import('../src/overture/paper.ts')
hooks.deregister()
const picture={complete:true,width:1000,height:1000,naturalWidth:1000,naturalHeight:1000},art=new Proxy({},{get:()=>picture})
// The next thing on the picture is the pair of points, in opposite corners, with nothing in them and under no clip.
const covered=(drawn,i,w,h)=>assert.deepEqual(drawn.slice(i+1,i+3).map(d=>[d.how,...d.at,d.clips,d.mode,d.color]),
  [['fillRect',0,0,1,1,0,'lighter','#00000001'],['fillRect',w-1,h-1,1,1,0,'lighter','#00000001']])
// The hands stay out of the picture.
const seen=(w,h,t)=>{const {c,drawn}=canvas(w,h),copy={desk:1,hold:0,steady:0,follow:0,draw(){},pencil(){}};new Paper(art).draw(c,w,h,t,false,undefined,copy);return drawn}

for(const [name,find] of [['the shadow of the book',(d,W,H)=>d.at.join()===[-7,-5,W+19,H+24].join()],['the shade along its spine',(d,W,H)=>d.mode==='multiply'&&d.at.join()===[0,0,26,H].join()]])
  test('Behind '+name+', the next drawing reaches across the picture',()=>{
    for(const [w,h,W,H] of [[1920,1080,710,431],[2560,1440,710,431],[780,1688,410,560]])for(const t of [-3,-1,0]){
      const drawn=seen(w,h,t),at=drawn.findIndex(d=>d.how==='fillRect'&&find(d,W,H))
      assert.ok(at>=0,name+' is there');covered(drawn,at,w,h)
    }
  })
