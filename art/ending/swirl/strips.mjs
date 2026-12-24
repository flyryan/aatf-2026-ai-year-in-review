// Pictures and painted canvases sent in strips by world/send.ts, against the
// same source sent whole and turned by the graphics card, row by row:
//   python3 working/opus/far.py . --as NAME --gpu -- node art/ending/swirl/strips.mjs
//   node art/ending/swirl/strips.mjs webkit      on a Mac, through turn.py
import {createServer} from 'vite'
import * as browsers from 'playwright'
const which=process.argv[2]??'chromium'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await browsers[which].launch(which==='chromium'&&process.platform==='darwin'?{channel:'chrome'}:{})
let failed=0
try{
  const page=await browser.newPage();page.on('pageerror',e=>{failed++;console.log('FAILED  '+e.message)})
  await page.goto(server.resolvedUrls.local[0]+'src/ending/year/look.html');await page.waitForFunction(()=>window.begin,null,{timeout:120000})
  for(const [ok,text] of await page.evaluate(async()=>{
    const {renderer:r,kit}=window.credits,g=r.getContext(),fb=g.createFramebuffer(),out=[]
    // No row looks like another; a part is see-through.
    const paint=(w,h,o)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const p=c.getContext('2d',o);for(let y=0;y<h;y++){p.fillStyle=`rgb(${y%256},${(y>>8)*40},${(y*37)%256})`;p.fillRect(0,y,w,1)}p.clearRect(w*.2,0,w*.1,h);p.globalAlpha=.4;p.fillStyle='#fa3';p.fillRect(w*.2,h*.1,w*.1,h*.5);p.globalAlpha=1;p.fillStyle='#fff';p.font=h*.3+'px serif';p.fillText('Type',w*.4,h*.7);return c}
    const load=async p=>{const i=new Image();i.src='/'+p+'.webp';await i.decode();return i}
    const read=(t,w,h)=>{g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);const d=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,d);return d}
    const sources=[['canvas, one strip',paint(200,60)],['canvas',paint(1000,407)],['canvas that is read',paint(1000,407,{willReadFrequently:true})],['large canvas',paint(2200,901)]]
    for(const p of ['june/engine','june/coach','july/waterfront','ending/snow/sit','ending/landing/him'])sources.push([p,await load(p)])
    for(const [name,s] of sources){
      const w=s.naturalWidth??s.width,h=s.naturalHeight??s.height,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t)
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,s)
      const truth=read(t,w,h);g.deleteTexture(t);r.resetState()
      const steps=kit.send(s,{color:'',mipmaps:false});let next,longest=0
      do{const a=performance.now();next=steps.next();longest=Math.max(longest,performance.now()-a);if(next.value==='wait')await new Promise(go=>setTimeout(go,1))}while(!next.done)
      const d=read(r.properties.get(next.value).__webglTexture,w,h),rows=new Set();let most=0;next.value.dispose();r.resetState()
      for(let i=0;i<d.length;i++){const q=Math.abs(d[i]-truth[i])*truth[i|3]/255;if(q>most)most=q;if(q>2)rows.add(Math.floor(i/4/w))}
      out.push([!rows.size,`${name}, ${w}x${h}: ${rows.size?rows.size+' rows are wrong':'every row in its place'}, differs by at most ${most.toFixed(1)} of 255, longest step ${longest.toFixed(0)} ms`])
    }
    return out
  })){if(!ok)failed++;console.log((ok?'ok      ':'FAILED  ')+text)}
}finally{await browser.close();await server.close()}
console.log(which+': '+(failed?failed+' failed':'all well'));process.exitCode=failed?1:0
