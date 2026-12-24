// The landing's own room and page, large, for the glass sheets of `open`:
//   node art/ending/open/bake.mjs      then   python art/ending/open/cut.py
// Everything is drawn by src/ending/landing/. Run it again when that changes.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='working/ending/build/hall/bake/'
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}})
  page.on('pageerror',e=>console.log('[error]',e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?landing&capture')
  await page.waitForFunction(()=>window.capture,null,{timeout:300000})
  const geometry={}
  for(const phone of [false,true]){
    const got=await page.evaluate(async phone=>{
      const [macro,paint,print,room,times]=await Promise.all(['landing/macro','../overture/paint','landing/page','landing/room','landing/times'].map(n=>import('/src/ending/'+n+'.ts').catch(()=>import('/src/'+n.replace('../','')+'.ts'))))
      const land=window.film.first,k=2,[pw,ph]=print.size(phone),r=print.dotSize(phone),dots=print.dots(phone),box=room.world[phone?'tall':'wide'],files={}
      await window.capture(40,phone?590:1600,phone?1280:900)
      const save=(name,c)=>{files[name]=c.canvas.toDataURL('image/png').split(',')[1]}
      const canvas=(w,h,fill)=>{const c=document.createElement('canvas').getContext('2d');c.canvas.width=Math.round(w);c.canvas.height=Math.round(h);if(fill){c.fillStyle=fill;c.fillRect(0,0,w,h)};c.imageSmoothingQuality='high';return c}
      // The room, in its own units, two pixels each.
      {
        const c=canvas(box.w*k,box.h*k),view=new DOMMatrix().scale(k).translate(-box.x,-box.y),here=land.rooms[phone?'tall':'wide']
        here.resize(c,c.canvas.width,c.canvas.height)
        here.draw(c,c.canvas.width,c.canvas.height,times.cues.page.leave,view,k,true)
        save('room',c)
      }
      // The book from straight above, with its shadow.
      const edge=44,fine=3
      {
        const c=canvas((pw+2*edge)*fine,(ph+2*edge)*fine)
        c.scale(fine,fine);c.translate(edge,edge);land.flat(c,phone);save('page',c)
      }
      // The two dots in wax, the last one glowing, as light and as what lets
      // through: picture = light + through * whatever is below.
      const near=16,area=[dots[1][0]-r*1.6,dots[2][1]-r*2.3,dots[2][0]+r*2.3-dots[1][0]+r*1.6,r*4.6]
      const over=fill=>{
        const c=canvas(area[2]*near,area[3]*near,fill)
        c.scale(near,near);c.translate(-area[0],-area[1])
        macro.wax(c,phone,1)
        const [x,y]=dots[2]
        paint.spot(c,x,y,r*2.2,r*2.2,'#ff5a3c8c','#ff5a3c66','#ff5a3c30','#ff5a3c0e','#ff5a3c00')
        paint.spot(c,x,y,r,r*.96,'#ff8a62f2','#ff6a48e6','#ff5a3cc4','#ff5a3c66','#ff5a3c00')
        return c
      }
      const dark=over('#000'),light=over('#fff'),a=dark.getImageData(0,0,dark.canvas.width,dark.canvas.height),b=light.getImageData(0,0,dark.canvas.width,dark.canvas.height)
      for(let i=0;i<a.data.length;i+=4)for(let j=0;j<3;j++)b.data[i+j]-=a.data[i+j]
      light.putImageData(b,0,0);save('wax',dark);save('through',light)
      const place=m=>[m.a,m.b,m.c,m.d,m.e,m.f]
      return {files,shape:{size:[pw,ph],edge,dots,r,area,box:[box.x,box.y,box.w,box.h],page:phone?place(room.placement(true,.5)):[16/9,2.4].map(x=>place(room.placement(false,x)))}}
    },phone)
    for(const [name,data] of Object.entries(got.files))writeFileSync(out+(phone?'tall-':'wide-')+name+'.png',Buffer.from(data,'base64'))
    geometry[phone?'tall':'wide']=got.shape
  }
  writeFileSync(out+'shape.json',JSON.stringify(geometry,null,1));console.log(JSON.stringify(geometry))
}finally{await browser.close();await server.close()}
