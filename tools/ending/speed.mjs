// How long one picture takes on this machine's own graphics card, and where:
//   node tools/ending/speed.mjs snow 4,10,20 [1844x1383] [webkit|chromium]
// Draws pictures around each moment and waits for the card after each. The
// parts: `film` is the finished film drawing itself on its canvas, `update` the
// station's own code without that, `upload` canvases going to the card.
//   … speed.mjs table [seconds between two moments, 3]
//   … speed.mjs table 42:52:.5        only this part of the ending, from its start on
//   … speed.mjs table snow            one station with both handovers, every second
// The landing and the credits with all handovers, three times over: the middle and the
// worst picture of every moment, and per station.
//   … speed.mjs snow steps
// Every step of the preparation instead: its script, and until the card is done.
import {createServer} from 'vite'
import * as browsers from 'playwright'
import {part,start,landing,duration,stations,at as begins} from './place.mjs'
const light=process.argv.includes('light'),[first,at='1',size='1844x1383',which='webkit']=process.argv.slice(2).filter(a=>a!=='light'),table=first==='table',only=table?'all':first,[w,h]=size.split('x').map(Number)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await browsers[which].launch(which==='chromium'?{channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-features=Metal']}:{})
try{
  const page=await browser.newPage({viewport:{width:Math.round(w/2),height:Math.round(h/2)},deviceScaleFactor:2})
  page.on('pageerror',e=>console.log('[error]',e.message))
  page.on('console',m=>{if(m.type()==='error')console.log('[error]',m.text().slice(0,600))})
  // Uploads, by what is sent and how large it is.
  await page.addInitScript(()=>{
    const sent=window.sent={},p=WebGL2RenderingContext.prototype
    for(const name of ['texImage2D','texSubImage2D','linkProgram','getProgramParameter','generateMipmap','readPixels']){
      const old=p[name]
      p[name]=function(...a){
        const t=performance.now(),r=old.apply(this,a),d=performance.now()-t,s=a.at(-1)
        const key=name.startsWith('tex')?s instanceof HTMLCanvasElement?'canvas '+s.width+'x'+s.height:s&&s.width?s.constructor.name+' '+s.width+'x'+s.height:'data':name
        const o=sent[key]??={ms:0,n:0};o.ms+=d;o.n++
        return r
      }
    }
  })
  const steps=at==='steps'
  await page.goto(server.resolvedUrls.local[0]+'ending.html?size='+size+(only==='all'?'':'&only='+only)+(steps?'&steps':''))
  await page.waitForFunction(()=>window.film,null,{timeout:300000})
  // The paused player goes on drawing its own second. Between two of our
  // pictures that would empty whatever a station keeps from one to the next.
  if(!steps)await page.evaluate(()=>{window.requestAnimationFrame=()=>0;return new Promise(go=>setTimeout(go,150))})
  // With `light` anywhere behind it: the coarser floor and air of a slow machine.
  if(light)await page.evaluate(()=>(window.film.reel??window.film.credits).lighter())
  if(table){
    // Without a number behind it, `at` is still its default of one second.
    const [from,to,gap]=at.includes(':')?at.split(':').map(Number):at==='landing'||at in begins?part(at):[.5,duration-.2,process.argv[3]>0?Number(at):3]
    const {rows,errors}=await page.evaluate(async({w,h,from,to,gap,start})=>{
      const f=window.film,all={},px=new Uint8Array(4),errors=[],land=window.credits;f.resize(w,h)
      // One pixel of a painted canvas, asked for by a small one of our own.
      const eye=document.createElement('canvas').getContext('2d',{willReadFrequently:true});eye.canvas.width=eye.canvas.height=1
      const paint={RGBA:0,UNSIGNED_BYTE:0,readPixels(){eye.drawImage(f.shown,0,0,1,1,0,0,1,1);eye.getImageData(0,0,1,1)}}
      for(let round=0;round<3;round++)for(let t=from-land;t<to-land;t+=gap){
        try{
          f.last=start+land+t
          for(const since=performance.now();!f.there();await new Promise(go=>setTimeout(go,20))){
            void f.hurry();if(performance.now()-since>40000)throw Error('not ready')
          }
          const g=t<0?paint:f.reel.renderer.getContext()
          for(let i=0;i<20;i++){
            const a=performance.now();f.frameAt(start+land+t+i/60);const b=performance.now()
            g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);const e=performance.now()
            if(i>4)(all[t]??=[]).push([e-a,b-a,round])
            await new Promise(go=>setTimeout(go,1))
          }
        }catch(e){errors.push(t+': '+e.message)}
      }
      return {rows:all,errors}
    },{w,h,from,to,gap:gap||1,start})
    const middle=a=>{const s=[...a].sort((x,y)=>x-y);return (s[(s.length-1)>>1]+s[s.length>>1])/2}
    const at0={landing:-landing,...begins},ids=['landing',...stations.map(([id])=>id)]
    const list=Object.entries(rows).map(([t,x])=>({t:Number(t),id:ids.findLast(id=>at0[id]<=Number(t)),all:x.map(y=>y[0]),script:x.map(y=>y[1]),rounds:[0,1,2].map(r=>middle(x.filter(y=>y[2]===r).map(y=>y[0])))})).sort((a,b)=>a.t-b.t)
    console.log('station   middle  worst  script   slowest moments (seconds of the station: middle / worst)')
    for(const id of ids){
      const l=list.filter(x=>x.id===id);if(!l.length)continue
      const slow=[...l].sort((a,b)=>middle(b.all)-middle(a.all)).slice(0,4)
      const top=l.flatMap(x=>x.all.map(ms=>[ms,x.t-at0[id]])).sort((a,b)=>b[0]-a[0]).filter(([ms])=>ms>16).slice(0,3)
      console.log(id.padEnd(9),middle(l.flatMap(x=>x.all)).toFixed(1).padStart(6),Math.max(...l.flatMap(x=>x.all)).toFixed(0).padStart(6),middle(l.flatMap(x=>x.script)).toFixed(1).padStart(7),'  '+slow.map(x=>(x.t-at0[id]).toFixed(1)+': '+middle(x.all).toFixed(1)+' / '+Math.max(...x.all).toFixed(0)).join(',  ')+(top.length?'   largest '+top.map(([ms,t])=>ms.toFixed(0)+' at '+t.toFixed(1)).join(', '):''))
    }
    const over=list.flatMap(x=>x.all).filter(x=>x>16).length,n=list.flatMap(x=>x.all).length
    console.log(n+' pictures, '+over+' above 16 ms, '+list.flatMap(x=>x.all).filter(x=>x>11).length+' above 11 ms. The three rounds, middle of all: '+[0,1,2].map(r=>middle(list.map(x=>x.rounds[r])).toFixed(1)).join(', '))
    for(const e of errors.slice(0,5))console.log('[error] '+e)
  }
  const out=table?[]:steps?await page.evaluate(()=>{
    const all=window.steps,sum=k=>all.reduce((s,x)=>s+x[k],0).toFixed(0)
    return [all.length+' steps, script '+sum('script')+' ms, with the card '+sum('card')+' ms',
      ...all.map((x,i)=>({...x,i})).filter(x=>x.script>4||x.card>8).map(x=>'step '+x.i+' ('+x.id+'): script '+x.script.toFixed(0)+', card '+x.card.toFixed(0)+' ms   '+x.where)]
  }):await page.evaluate(async({at,w,h,all,start})=>{
    const f=window.film,rows=[],reel=all?f.reel:f.credits
    f.resize(w,h)
    let film=0,update=0
    const host=reel.host,old=host.film
    host.film=(...a)=>{const t=performance.now(),r=old(...a);film+=performance.now()-t;return r}
    for(const t of at){
      const t0=all?start+window.credits+t:t
      if(all)await reel.ready(t)
      for(const p of reel.places)if(p.station&&!p.timed){
        const s=p.station,u=s.update.bind(s);p.timed=true
        s.update=x=>{const a=performance.now();u(x);update+=performance.now()-a}
      }
      const c=f.shown,g=c.getContext('webgl2'),px=new Uint8Array(4),times=[],sums={}
      for(let i=0;i<34;i++){
        film=update=0;for(const k in window.sent)delete window.sent[k]
        const a=performance.now();f.frameAt(t0+i/60);const b=performance.now(),sent=structuredClone(window.sent)
        g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);const e=performance.now()
        if(i>5){
          times.push([b-a,e-a,film,update-film])
          for(const [k,o] of Object.entries(sent)){const s=sums[k]??={ms:0,n:0};s.ms+=o.ms/28;s.n+=o.n/28}
        }
        await new Promise(go=>setTimeout(go,1))
      }
      // WebKit's clock counts whole milliseconds: means tell more than medians.
      const mean=k=>(times.reduce((s,x)=>s+x[k],0)/times.length).toFixed(1),worst=Math.max(...times.map(x=>x[1])).toFixed(0)
      const sent=Object.entries(sums).filter(([,o])=>o.ms>.15).sort((a,b)=>b[1].ms-a[1].ms).map(([k,o])=>k+' '+o.ms.toFixed(1)+' ms'+(o.n>1.2?' ×'+o.n.toFixed(0):'')).join(', ')
      rows.push(t+' s: '+mean(1)+' ms (worst '+worst+'), script '+mean(0)+' = film '+mean(2)+', update '+mean(3)+', the rest from: '+(sent||'nothing large')+'   at '+c.width+'x'+c.height)
    }
    return rows
  },{at:at.split(',').map(Number),w,h,all:only==='all',start})
  if(!table)console.log(only+' in '+which+'\n'+out.join('\n'))
}finally{await browser.close();await server.close()}
