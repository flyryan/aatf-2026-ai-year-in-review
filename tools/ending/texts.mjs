// Is one text ever written through another? Every piece of type and handwriting of the
// credits is drawn by itself, small, and laid over all the others of that moment.
//   node tools/ending/texts.mjs [41:53|snow] --size 1920x1080 [--rate 20]
// Seconds of the credits, all of them if none are given.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {part,landing,place} from './place.mjs'
const args=process.argv.slice(2),get=(n,d)=>args.includes('--'+n)?args[args.indexOf('--'+n)+1]:d
const [w,h]=get('size','1920x1080').split('x').map(Number),rate=Number(get('rate',20)),[from,to]=part(args[0],landing)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu']})
try{
  const page=await browser.newPage({viewport:{width:1200,height:1200}});page.on('pageerror',e=>console.log('[error]',e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&size='+w+'x'+h);await page.waitForFunction(()=>window.capture&&window.film,null,{timeout:300000})
  const {rows,pieces}=await page.evaluate(async({w,h,rate,from,to})=>{
    const c=window.film.reel,r=c.renderer,k=480/Math.max(w,h),W=Math.round(w*k),H=Math.round(h*k),Target=c.lens.type.constructor
    const small=new Target(W,H,{depthBuffer:false}),px=new Uint8Array(W*H*4),cam=c.camera,rows=new Map(),names=new Map(),pieces=new Set()
    const name=o=>{
      if(!names.has(o)){let p=o,s='';while(p&&p.parent&&p.parent!==c.scene){s='/'+p.parent.children.indexOf(p)+s;p=p.parent}
        const place=c.places.find(x=>x.station?.group===p)?.id??'between';names.set(o,place+s)}
      return names.get(o)
    }
    for(let i=0;i<(to-from)*rate;i++){
      const t=from+i/rate;if(t<=0)continue
      await window.capture(window.credits+t,w,h,false)
      const all=[];c.scene.traverseVisible(o=>{if(o.isMesh&&o.layers.isEnabled(3))all.push(o)})
      const seen=[],mask=cam.layers.mask,own=new Float32Array(W*H)
      for(const o of all){
        const old=o.layers.mask;o.layers.enable(9);cam.layers.set(9)
        r.setRenderTarget(small);r.setClearColor(0,0);r.clear();r.render(c.scene,cam)
        r.readRenderTargetPixels(small,0,0,W,H,px);o.layers.mask=old
        const m=new Uint8Array(W*H);let n=0
        for(let j=0;j<m.length;j++){const v=Math.max(px[j*4+3],px[j*4],px[j*4+1],px[j*4+2]);if(v>18)m[j]=v,n++}
        if(n>6)seen.push([name(o),m,n,o]),pieces.add(name(o))
      }
      cam.layers.mask=mask;r.setRenderTarget(null);r.setClearColor(0,1)
      for(let a=0;a<seen.length;a++)for(let b=a+1;b<seen.length;b++){
        // The red line is made of two: its core and its glow.
        const [A,x,,one]=seen[a],[B,y,,two]=seen[b];if(one.parent===two.parent&&one.parent.children.length===2)continue
        let n=0;for(let j=0;j<x.length;j++)if(x[j]&&y[j])n++
        if(n<8)continue
        const key=A+' + '+B,row=rows.get(key)??{from:t,to:t,most:0,when:t};if(n>row.most)row.most=n,row.when=t;row.to=t;rows.set(key,row)
      }
    }
    return {rows:[...rows],pieces:pieces.size}
  },{w,h,rate,from,to})
  console.log(pieces+' pieces of type')
  console.log(rows.length?'Laid over one another, seconds of the credits:':'No text lies over another')
  for(const [k,x] of rows)console.log(k+'  '+x.from.toFixed(2)+' to '+x.to.toFixed(2)+', most at '+x.when.toFixed(2)+' ('+place(landing+x.when)+'): '+x.most)
}finally{await browser.close();await server.close()}
