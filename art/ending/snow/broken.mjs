// Is there a pixel whose light is no number? The glow would spread it over the picture.
//   python3 working/opus/far.py . --as SNOW --gpu -- node art/ending/snow/broken.mjs 0:32:.1 1280x960 [--only pool] [--who]
// Reads the light before the lens. With --who it hides one part after the other where it finds one.
import {createServer} from 'vite'
import {chromium} from 'playwright'
const span=process.argv[2]??'0:32:.1',[w,h]=(process.argv[3]??'1280x960').split('x').map(Number),who=process.argv.includes('--who'),only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1]:'snow'
const times=span.includes(':')?(([a,b,s])=>Array.from({length:Math.floor((b-a)/s+1e-6)+1},(_,i)=>+(a+i*s).toFixed(3)))(span.split(':').map(Number)):span.split(',').map(Number)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:w,height:h}});page.on('pageerror',e=>console.log('[error]',e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?only='+only+'&size='+w+'x'+h);await page.waitForFunction(()=>window.film,null,{timeout:300000})
  const rows=await page.evaluate(async({times,w,h,who})=>{
    window.requestAnimationFrame=()=>0;await new Promise(go=>setTimeout(go,150))
    const f=window.film,c=f.credits,r=c.renderer,out=[];f.resize(w,h)
    const look=t=>{
      f.frameAt(t);let n=0,at=null
      for(const [name,o] of [['stage',c.lens.stage],['type',c.lens.type]]){
        const W=o.width,H=o.height,px=new Uint16Array(W*H*4);r.readRenderTargetPixels(o,0,0,W,H,px)
        for(let i=0;i<px.length;i++)if((px[i]&0x7c00)===0x7c00){n++;at??=name+' '+(i>>2)%W+','+(H-1-((i>>2)/W|0))+' of '+W+'x'+H+((px[i]&0x3ff)?' no number':' endless')}
      }
      return {n,at}
    }
    for(const t of times){
      const {n,at}=look(t);if(!n)continue
      const row={t,n,at,who:[]};out.push(row)
      if(!who)continue
      const parts=[];c.scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&o.visible)parts.push(o)})
      for(const o of parts){
        const old=o.layers.mask;o.layers.mask=0;const m=look(t).n;o.layers.mask=old
        if(m<n){let p=o,name='';while(p&&p!==c.scene){name='/'+(p.name||p.type)+(p.parent?p.parent.children.indexOf(p):'')+name;p=p.parent}
          row.who.push(name+' leaves '+m+': '+o.geometry.type+' '+(o.material.fragmentShader??'').replace(/\s+/g,' ').slice(-260))}
      }
    }
    return out
  },{times,w,h,who})
  for(const r of rows)console.log(r.t+' s: '+r.n+' values, first at '+r.at+(r.who.length?'\n   '+r.who.join('\n   '):''))
  console.log(rows.length?'FAILED '+rows.length+' of '+times.length+' moments':'all '+times.length+' moments are sound');if(rows.length)process.exitCode=1
}finally{await browser.close();await server.close()}
