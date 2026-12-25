// node --experimental-strip-types art/ending/landing/live.mjs
// Plays the first six seconds as the player does and holds every frame against the
// exact one for the same second: outside of the glass nothing may differ, inside
// only by what the film on the tube moves in half a picture.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {start} from '../../../tools/ending/place.mjs'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  for(const [w,h] of [[960,540],[443,960]]){
    const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>console.log('[error]',e.message))
    await page.goto(server.resolvedUrls.local[0]+'ending.html?');await page.waitForFunction(()=>window.film,null,{timeout:300000})
    console.log(w+'x'+h,await page.evaluate(async({w,h,start})=>{
      window.requestAnimationFrame=()=>0;await new Promise(go=>setTimeout(go,150))
      const f=window.film,S=start,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});f.resize(w,h)
      for(let i=0;i<9000&&(i<20||!f.first||f.warming);i++){f.prepareNext(S+.01);await new Promise(go=>setTimeout(go,2))}
      const L=f.first,own=L.kit.film;let drawn=0;L.kit.film=(...a)=>{drawn++;return own(...a)}
      const grab=()=>{g.drawImage(f.shown,0,0);return g.getImageData(0,0,w,h).data}
      const live=[],calls=[]
      // His paintings come while it plays, so every jump waits for its own.
      const ready=async t=>{while(!L.whole(t)){L.step(t);await new Promise(go=>setTimeout(go,1))}}
      for(let i=0;i<390;i++){await ready(i/60);drawn=0;f.frameAt(S+i/60+Math.sin(i*2.7)*.002*(i>0));calls.push(drawn);if(i%9===4)live.push([i,grab()])}
      let on=L.bend.live
      const box=t=>{const eye=L.inside.eye(w,h,t);return [w/2+(256-eye.x)*eye.k-2,h/2+(92-eye.y)*eye.k-2,w/2+(544-eye.x)*eye.k+2,h/2+(348-eye.y)*eye.k+2]}
      let out=0,most=0,mean=0,n=0
      for(const [i,a] of live){
        const t=i/60+Math.sin(i*2.7)*.002;await ready(t+1);L.seen={t:-1,at:-1e9};f.frameAt(S+t+1);await ready(t);L.seen={t:-1,at:-1e9};f.frameAt(S+t)
        const b=grab(),[x0,y0,x1,y1]=box(t);let s=0,k=0
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=(y*w+x)*4,d=Math.max(Math.abs(a[p]-b[p]),Math.abs(a[p+1]-b[p+1]),Math.abs(a[p+2]-b[p+2]));if(x<x0||x>x1||y<y0||y>y1){if(d>out)out=d}else{s+=d;k++;if(d>most)most=d}}
        mean+=s/k;n++
      }
      // A pause: the last frame is drawn again for its own second.
      for(let i=0;i<9;i++){f.frameAt(S+2+i/60);await new Promise(go=>setTimeout(go,16))}
      await new Promise(go=>setTimeout(go,400));const p=grab().slice();L.seen={t:-1,at:-1e9};f.frameAt(S+3);L.seen={t:-1,at:-1e9};f.frameAt(S+2+8/60);const q=grab();let paused=0;for(let i=0;i<p.length;i++)paused=Math.max(paused,Math.abs(p[i]-q[i]))
      return JSON.stringify({played:on,filmDrawnPerFrame:(calls.reduce((a,b)=>a+b)/calls.length).toFixed(3),outsideMost:out,insideMean:(mean/n).toFixed(3),insideMost:most,pausedMost:paused})
    },{w,h,start}));await page.close()
  }
}finally{await browser.close();await server.close()}
