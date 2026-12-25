// node art/ending/landing/seams.mjs [1920x1080] [0-49.6,…] [40]
// Where a picture leaps although the ones before and after it move calmly. It compares all
// neighbours at 60 a second and names the second, how much leaps and the box it is in. Run it
// after every change to a movement, a drawing or the camera, wide and as 1080x1920. Bangs, the
// click, the two cuts and blinks are meant to be in the list; nothing else is.
import {createServer} from 'vite'
import {chromium} from 'playwright'
const [size='1920x1080',parts='0-49.6',many='40']=process.argv.slice(2),[w,h]=size.split('x').map(Number)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});page.on('pageerror',e=>console.log('ERROR '+e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&size='+size);await page.waitForFunction(()=>window.capture,null,{timeout:120000})
  for(const part of parts.split(',')){
    const [a,b]=part.split('-').map(Number)
    const got=await page.evaluate(async({a,b,w,h,many})=>{
      const c=new OffscreenCanvas(Math.round(w/4),Math.round(h/4)).getContext('2d',{willReadFrequently:true}),W=c.canvas.width,H=c.canvas.height,X=W>>2,Y=H>>2,maps=[],found=[];let was
      const wide=m=>{const o=new Float32Array(X*Y);for(let y=0;y<Y;y++)for(let x=0;x<X;x++){let v=0;for(let j=Math.max(0,y-2);j<=Math.min(Y-1,y+2);j++)for(let i=Math.max(0,x-2);i<=Math.min(X-1,x+2);i++)v=Math.max(v,m[j*X+i]);o[y*X+x]=v}return o}
      for(let i=0;a+i/60<=b+1e-6;i++){
        const t=Math.round((a+i/60)*1000)/1000;await window.capture(t,w,h,false)
        c.imageSmoothingQuality='high';c.drawImage(window.shown(),0,0,W,H)
        const d=c.getImageData(0,0,W,H).data
        if(was){
          const m=new Float32Array(X*Y);for(let y=0;y<Y*4;y++)for(let x=0;x<X*4;x++){const p=(y*W+x)*4;m[(y>>2)*X+(x>>2)]+=(Math.abs(d[p]-was[p])+Math.abs(d[p+1]-was[p+1])+Math.abs(d[p+2]-was[p+2]))/48}
          maps.push({t,m,near:wide(m)});if(maps.length>3)maps.shift()
          if(maps.length===3){const [p,q,r]=maps;let sum=0,most=0,x0=X,x1=0,y0=Y,y1=0;for(let k=0;k<X*Y;k++){const e=q.m[k]-1.5*Math.max(p.near[k],r.near[k])-3;if(e>0){sum+=e;most=Math.max(most,e);const x=k%X,y=k/X|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
            if(sum>15)found.push({t:q.t,sum,most,box:[x0*16,y0*16,x1*16+16,y1*16+16]})}
        }
        was=d
      }
      return found.sort((p,q)=>q.sum-p.sum).slice(0,many).sort((p,q)=>p.t-q.t).map(f=>f.t.toFixed(3)+'  sum '+f.sum.toFixed(0)+'  most '+f.most.toFixed(0)+'  in '+f.box)
    },{a,b,w,h,many:+many})
    console.log('== '+size+' '+part);console.log(got.join('\n'))
  }
}finally{await browser.close();await server.close()}
