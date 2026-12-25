// node art/ending/landing/jump.mjs [22.6,24.1,…] — the same moment after a jump and after playing up to it
import {createServer} from 'vite'
import {chromium} from 'playwright'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const open=async q=>{
    const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>console.log('[error]',e.message))
    await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&'+q);await page.waitForFunction(()=>window.capture,null,{timeout:300000})
    await page.evaluate(()=>{
      const c=document.createElement('canvas'),kept=window.kept={}
      window.take=async(t,w,h,name)=>{await window.capture(t,w,h,false);c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(window.shown(),0,0);kept[name]=g.getImageData(0,0,w,h).data}
      window.differ=(a,b)=>{const x=kept[a],y=kept[b];let n=0,most=0,s=0;for(let i=0;i<x.length;i++){const d=Math.abs(x[i]-y[i]);s+=d;if(d>1)n++;if(d>most)most=d}return (100*n/x.length).toFixed(3)+' % differ, most '+most+', mean '+(s/x.length).toFixed(4)}
    })
    return page
  }
  for(const [w,h] of [[1920,1080],[590,1280]]){
    const moments=process.argv[2]?process.argv[2].split(',').map(Number):[1.1,2.71,5,5.93,6.63,7.83,8.87,10.4,11.27,12.61,14.63,17.9,18.83,20.6,21.37,22.61,23.3,24.41,25.71,27.6,29.3,31.3,33.3,35.57,36.71,38.77,40.01,41.9,42.63,43.77,45.41,46.47,48.91]
    // Fresh page for every jump would take minutes: a page that saw nothing else but another moment will do.
    for(const [i,t] of moments.entries()){
      const page=await open('landing');
      const out=await page.evaluate(async({t,w,h,i})=>{
        await window.take(t,w,h,'jump')
        for(let u=Math.max(0,t-(i%3?4:.5));u<t-.004;u+=1/30)await window.capture(u,w,h,false)
        await window.take(t,w,h,'play');return window.differ('jump','play')
      },{t,w,h,i})
      if(!out.startsWith('0.000 %'))console.log(w+'x'+h,t,out)
      await page.close()
    }
    console.log(w+'x'+h+': '+moments.length+' moments compared')
  }
}finally{await browser.close();await server.close()}
