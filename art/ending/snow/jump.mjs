// Is a moment the same picture after a jump as after playing up to it?
//   python3 working/opus/far.py . --as SNOW --gpu -- node art/ending/snow/jump.mjs [1.5,8,29.87] [1280x720] [--credits]
// Plays a second and a half up to each moment, then jumps there from two other places.
// With --credits the times count from the first moment of the credits, and all of them are there.
import {createServer} from 'vite'
import {chromium} from 'playwright'
const times=(process.argv[2]??'-1,2.4,5.3,7.5,10,13.5,17.1,18.9,20.2,20.9,21.7,23.4,24.15,25.02,26.05,26.62,27.3,28.8,29.87,31.2').split(',').map(Number),[w,h]=(process.argv[3]??'1280x720').split('x').map(Number)
const whole=process.argv.includes('--credits')
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:w,height:h}});page.on('pageerror',e=>console.log('[error]',e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?'+(whole?'':'only=snow&')+'capture&size='+w+'x'+h);await page.waitForFunction(()=>window.capture,null,{timeout:300000})
  const rows=await page.evaluate(async({times,w,h,whole})=>{
    const add=whole?window.credits:0,show=t=>window.capture(t+add,w,h,false)
    const grab=async t=>{
      await show(t)
      const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(window.shown(),0,0);return x.getImageData(0,0,w,h).data
    }
    const rows=[]
    for(const t of times){
      let played;for(let i=45;i>=0;i--)if(i)await show(t-i/30-.004);else played=await grab(t)
      for(const from of whole?[t>32?19.3:46.6,30.9]:[t>16?3.3:30.6,14.9]){
        await show(from);const jumped=await grab(t);let n=0,most=0,x0=w,y0=h,x1=0,y1=0
        for(let i=0;i<played.length;i++){const d=Math.abs(played[i]-jumped[i]);if(!d)continue;n++;most=Math.max(most,d);const p=i>>2,x=p%w,y=p/w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
        rows.push({t,from,n,share:(100*n/played.length).toFixed(3)+' %',most,where:n?[x0,y0,x1,y1].join():''})
      }
    }
    return rows
  },{times,w,h,whole})
  for(const r of rows)console.log(r.t+' s, from '+r.from+': '+(r.n?r.share+' of the values differ, by up to '+r.most+', within '+r.where:'the same'))
  if(rows.some(r=>r.n)){console.log('FAILED');process.exitCode=1}
}finally{await browser.close();await server.close()}
