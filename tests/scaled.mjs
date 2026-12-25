import assert from 'node:assert/strict'
import test from 'node:test'

const sheets=[]
const context=canvas=>({canvas,imageSmoothingQuality:'low',calls:[],matrix:{a:1,b:0,c:0,d:1},
  getTransform(){return this.matrix},drawImage(...a){this.calls.push([this.imageSmoothingQuality,...a])}})
globalThis.document={createElement(){const el={};el.getContext=()=>el.context??=context(el);sheets.push(el);return el}}
const load=async(vendor,name='scaled')=>{
  Object.defineProperty(globalThis,'navigator',{value:{vendor},configurable:true})
  return (await import('../src/overture/paint.ts?'+vendor))[name]
}
const plaster=()=>({width:1024,height:1024})

test('Safari scales a picture drawn many times a frame once, not once a call',async()=>{
  const scaled=await load('Apple Computer, Inc.'),im=plaster(),c=context({})
  c.imageSmoothingQuality='medium'
  c.matrix={a:0,b:.5,c:-.5,d:0}
  for(let i=0;i<48;i++)scaled(c,im,i*20,0,20,1024,i*10,0,20,1024)
  assert.equal(sheets.length,1)
  assert.deepEqual([sheets[0].width,sheets[0].height],[512,512])
  assert.deepEqual(c.calls[3],['low',sheets[0],30,0,10,512,30,0,20,1024])
  assert.ok(c.calls.every(([quality,picture])=>quality==='low'&&picture===sheets[0]))
  assert.equal(c.imageSmoothingQuality,'medium')
  c.matrix={a:2,b:0,c:0,d:2};scaled(c,im,0,0,1024,1024,0,0,1024,1024)
  assert.equal(c.calls.at(-1)[1],im)
  c.matrix={a:1e-6,b:0,c:0,d:0};scaled(c,im,0,0,1024,1024,0,0,1024,1024)
  assert.deepEqual([c.calls.at(-1)[1].width,sheets.length],[4,8])
})

test('Every other browser and every plain drawing keeps the picture itself',async()=>{
  sheets.length=0
  for(const [vendor,quality] of [['Google Inc.','medium'],['','medium'],['Apple Computer, Inc.','low'],['Apple Computer, Inc.','high']]){
    const scaled=await load(vendor),im=plaster(),c=context({})
    c.imageSmoothingQuality=quality;c.matrix={a:.1,b:0,c:0,d:.1}
    scaled(c,im,3,0,20,1024,7,8,20,1024)
    assert.deepEqual(c.calls,[[quality,im,3,0,20,1024,7,8,20,1024]])
  }
  assert.equal(sheets.length,0)
})

test('Safari cuts the pieces of a picture along whole pixels, and nothing in them moves',async()=>{
  const piece=await load('Apple Computer, Inc.','piece')
  for(const zoom of [1,.31]){
    const im=plaster(),c=context({});c.imageSmoothingQuality='medium';c.matrix={a:zoom,b:0,c:0,d:zoom}
    for(let i=0;i<60;i++){
      const [sx,sy,sw,sh,x,y,w,h]=[i*17.07,3.3,17.07,640.4,i*9.1,-20,18.2,321]
      piece(c,im,sx,sy,sw,sh,x,y,w,h)
      const [,small,u,v,wide,high,...at]=c.calls.at(-1),k=small.width/1024
      for(const n of [u,v,wide,high])assert.equal(n,Math.round(n))
      // All of the asked piece is there, with less than one more pixel on each side.
      for(const [from,size,start,count] of [[sx*k,sw*k,u,wide],[sy*k,sh*k,v,high]]){
        assert.ok(start<=from+1e-5&&start>from-1&&start+count<=small.width)
        assert.ok(start+count>=Math.min(small.width,from+size)-1e-5&&start+count<from+size+1)
      }
      // Any point of the picture still lands where it did.
      for(const [px,py] of [[sx,sy],[sx+sw,sy+sh]]){
        assert.ok(Math.abs(at[0]+(px*k-u)/wide*at[2]-(x+(px-sx)/sw*w))<1e-6)
        assert.ok(Math.abs(at[1]+(py*k-v)/high*at[3]-(y+(py-sy)/sh*h))<1e-6)
      }
    }
    assert.equal(c.imageSmoothingQuality,'medium')
  }
})

test('Other browsers draw such a piece exactly as asked',async()=>{
  const piece=await load('Google Inc.','piece'),im=plaster(),c=context({})
  c.imageSmoothingQuality='medium';c.matrix={a:.1,b:0,c:0,d:.1}
  piece(c,im,3.5,0,20.25,1024,7,8,20,1024)
  assert.deepEqual(c.calls,[['medium',im,3.5,0,20.25,1024,7,8,20,1024]])
})

// A piece that reaches past its picture. Safari on an iPad stretched what was left of
// it over the whole place, and the fox in October stood twice as tall.
const past=[
  [-65,-845,2051,2770,0,0,1,1],[1700,3,440,500,-20,7,220,900],[-9,-9,60,60,5,5,30,10],[100,1070,700,20,0,0,350,3]
]
test('Safari is never asked for more than there is of a picture, and no point of it moves',async()=>{
  const within=await load('Apple Computer, Inc.','within'),im={width:1920,height:1080}
  for(const piece of past){
    const [sx,sy,sw,sh,x,y,w,h]=piece,c=context({});within(c,im,...piece)
    const [,,l,t,wide,high,...at]=c.calls[0]
    assert.ok(l>=0&&t>=0&&l+wide<=1920&&t+high<=1080)
    assert.deepEqual([l,t,l+wide,t+high],[Math.max(0,sx),Math.max(0,sy),Math.min(1920,sx+sw),Math.min(1080,sy+sh)])
    for(const [px,py] of [[l,t],[l+wide,t+high]]){
      assert.ok(Math.abs(at[0]+(px-l)/wide*at[2]-(x+(px-sx)/sw*w))<1e-9)
      assert.ok(Math.abs(at[1]+(py-t)/high*at[3]-(y+(py-sy)/sh*h))<1e-9)
    }
  }
  const c=context({})
  within(c,im,2000,0,50,50,0,0,1,1);within(c,im,0,-80,50,80,0,0,1,1)
  assert.equal(c.calls.length,0)
  within(c,im,0,0,1920,1080,3,4,5,6)
  assert.deepEqual(c.calls,[['low',im,0,0,1920,1080,3,4,5,6]])
})
test('Chrome is asked for the whole piece as before, so its pictures stay the same to the value',async()=>{
  const within=await load('Google Inc.','within'),im={width:1920,height:1080},c=context({})
  for(const piece of past)within(c,im,...piece)
  assert.deepEqual(c.calls,past.map(piece=>['low',im,...piece]))
})

// Safari empties every kept picture when its graphics process stops. These canvases can hear of it.
const ears={},page={createElement(){
  const el={addEventListener:(kind,f)=>(ears[kind]??=[]).push(f)}
  el.getContext=()=>new Proxy({canvas:el},{get:(o,k)=>o[k]??(/^create/.test(k)?()=>({addColorStop(){}}):()=>{}),set:()=>true})
  sheets.push(el)
  return el
}}
const stop=()=>{ears.webglcontextlost.forEach(f=>f({preventDefault(){}}));ears.webglcontextrestored.forEach(f=>f())}
async function heard(play){
  const before=globalThis.document
  globalThis.document=page
  try{await play()}finally{globalThis.document=before}
}
test('Safari paints a glow once, and again after its graphics process has stopped',()=>heard(async()=>{
  const glow=await load('Apple Computer, Inc.','glow')
  const c=context({}),draw=(...colors)=>{glow(c,10,20,5,6,...colors);return c.calls.at(-1)}
  const [,first,...place]=draw('#fff','rgba(9, 8, 7, 0)')
  assert.deepEqual(place,[5,14,10,12])
  assert.equal(draw('#fff','rgba(9, 8, 7, 0)')[1],first)
  assert.notEqual(draw('#fff','#fff0')[1],first)
  stop()
  const again=draw('#fff','rgba(9, 8, 7, 0)')[1]
  assert.notEqual(again,first)
  assert.equal(draw('#fff','rgba(9, 8, 7, 0)')[1],again)
}))
test('Safari halves a picture once, and again after every stop of its graphics process',()=>heard(async()=>{
  for(const name of ['scaled','piece']){
    const draw=await load('Apple Computer, Inc.',name),pictures=[plaster(),plaster()],c=context({})
    c.imageSmoothingQuality='medium';c.matrix={a:.5,b:0,c:0,d:.5}
    const small=()=>pictures.map(im=>{draw(c,im,0,0,512,512,0,0,512,512);return c.calls.at(-1)[1]})
    let last=small()
    for(let i=0;i<2;i++){
      const made=sheets.length
      assert.deepEqual(last.map(el=>el.width),[512,512])
      assert.deepEqual(small().map((el,j)=>el===last[j]),[true,true])
      assert.equal(sheets.length,made)
      const old=last
      stop();last=small()
      assert.ok(last.every(el=>!old.includes(el)),name+' still draws from an empty copy')
      assert.equal(sheets.length,made+2)
    }
  }
  // One listener is enough for all pictures.
  assert.ok(ears.webglcontextrestored.length<=2)
}))
