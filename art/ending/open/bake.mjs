// The landing's own room and page, large, for the glass sheets of `open`:
//   node art/ending/open/bake.mjs      then   python art/ending/open/cut.py
// Everything is drawn by src/ending/landing/. Run it again when that changes.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='working/ending/build/hall/bake/'
mkdirSync(out,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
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
      const [macro,print,wax,hand,room,times]=await Promise.all(['macro','page','wax','hand','room','times'].map(n=>import('/src/ending/landing/'+n+'.ts'))),{spot}=await import('/src/overture/paint.ts')
      const land=window.film.first,{cues}=times,[pw,ph]=print.size(phone),r=print.dotSize(phone),dots=print.dots(phone),files={},f2=n=>Math.round(n*100)/100
      const run=g=>{let x;do x=g.next();while(!x.done);return x.value}
      const save=(name,c)=>{files[name]=c.canvas.toDataURL('image/png').split(',')[1]}
      const canvas=(w,h,fill)=>{const c=document.createElement('canvas').getContext('2d');c.canvas.width=Math.round(w);c.canvas.height=Math.round(h);if(fill){c.fillStyle=fill;c.fillRect(0,0,w,h)};c.imageSmoothingQuality='high';return c}
      // The room as he leaves it, in its own units, two pixels each: whole, without him and the
      // page, and he alone. In four parts, because the landing draws no picture larger than its own.
      const at=cues.page.leave-.001,k=2,box=phone?{x:0,y:-257.8,w:1000,h:1212}:{x:-303.8,y:-116.1,w:1684,h:902.7}
      await window.capture(at,phone?1000:1684,phone?1212:902)
      {
        const {inside,him,lying,glass}=land,eye=inside.eye,draws=him.draw,lies=lying.page,parts=2,w=box.w*k/parts,h=box.h*k/parts,paper=new DOMMatrix(),goes={size:0,swing:0}
        const every=(name,draw)=>{
          const all=canvas(box.w*k,box.h*k)
          for(let i=0;i<parts;i++)for(let j=0;j<parts;j++){
            const part=canvas(Math.round(w),Math.round(h));inside.eye=()=>({k,x:box.x+(i+.5)*box.w/parts,y:box.y+(j+.5)*box.h/parts})
            draw(part,part.canvas.width,part.canvas.height);all.drawImage(part.canvas,i*w,j*h)
          }
          save(name,all)
        }
        const scene=(c,w,h)=>land.scene(c,w,h,at,false,phone,paper,goes,0)
        every('whole',scene)
        const room=land.long.room,cast=land.cast.draw,pass=land.rake.pass,on=inside.shows,glow=inside.glow,sharp=inside.sharp
        lying.page=()=>{};land.rake.pass=()=>{};him.draw=()=>{};every('room',scene)
        him.draw=draws;land.long.room=()=>{};land.cast.draw=()=>{};inside.shows=()=>false;inside.glow=()=>{};inside.sharp=()=>{}
        every('him',(c,w,h)=>{glass.size(w,h);glass.clear();scene(c,w,h)})
        Object.assign(inside,{eye,shows:on,glow,sharp});lying.page=lies;land.long.room=room;land.cast.draw=cast;land.rake.pass=pass
      }
      // The book from straight above, with its shadow, and at its left last year's leaf with
      // the pencil on it. The last two dots are not on it: they are wax.
      const edge=44,gutter=12,fine=3,left=pw+edge,plain=1.5,lean=(b=>Math.atan2(b.b,b.a))(print.above(phone?590:1600,phone?1280:900))
      // One to one, and not smoothed: otherwise Chrome draws it in tiles, with a clear row between two.
      const book=(w,x,q)=>{const c=canvas(w*q,(ph+2*edge)*q);c.imageSmoothingQuality=q===fine?'low':'high';c.scale(q,q);c.translate(x,edge);land.page.lie(c,phone,lean,true);print.dot(c,...dots[0],r,0,1);return c}
      save('page',book(pw+edge+gutter,gutter,fine))
      {const c=book(left-gutter,left,plain);hand.drawLeft(c,land.art,phone);save('leaf',c)}
      // The two dots in wax, and what of the thinner ones shows between. Over those lie the
      // paper's fibres, here as they are on the whole, and the shade of the wax (macro.ts).
      const near=20,area=[Math.round((dots[1][0]-r*1.5)*near)/near,Math.round((dots[2][1]-r*1.5)*near)/near,Math.round((dots[2][0]-dots[1][0]+r*3)*near)/near,Math.round(r*3*near)/near]
      {
        const layer=()=>{const c=canvas(area[2]*near,area[3]*near);c.scale(near,near);c.translate(-area[0],-area[1]);return c},c=layer(),over=layer()
        over.fillStyle='#ede8e0';over.fillRect(...area);over.globalCompositeOperation='multiply'
        for(const i of [1,2]){const [x,y]=dots[i];print.dot(c,x,y,r,i,1);spot(over,x+r*.10,y+r*.13,r*1.22,r*1.18,'#7a3a2a00','#7a3a2a00','#7a3a2a70','#7a3a2a00')}
        const {width:W,height:H}=c.canvas,thin=c.getImageData(0,0,W,H),dim=over.getImageData(0,0,W,H).data
        for(let i=0;i<dim.length;i++)if(i%4<3)thin.data[i]*=dim[i]/255
        c.putImageData(thin,0,0)
        for(const i of [1,2]){const w=run(print.crayon(r,i,near,phone));c.drawImage(w.canvas,dots[i][0]-w.n,dots[i][1]-w.n,2*w.n,2*w.n)}
        save('wax',c)
      }
      const m=room.placement(phone)
      return {files,shape:{size:[pw,ph],edge,gutter,left,dots,r,area:area.map(f2),box:[box.x,box.y,box.w,box.h],page:[m.a,m.b,m.c,m.d,m.e,m.f]}}
    },phone)
    for(const [name,data] of Object.entries(got.files))writeFileSync(out+(phone?'tall-':'wide-')+name+'.png',Buffer.from(data,'base64'))
    geometry[phone?'tall':'wide']=got.shape
  }
  writeFileSync(out+'shape.json',JSON.stringify(geometry,null,1));console.log(JSON.stringify(geometry))
}finally{await browser.close();await server.close()}
