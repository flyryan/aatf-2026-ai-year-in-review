// The end of the film on small screens and large ones: every way on is there and can be
// reached with a finger, and none of it lies over his face, the monitor's picture or the
// page. The film's own page with its own styles, and in place of the film the painting's
// measures.   SIZES='375x667 844x390' node --experimental-strip-types --test tests/ending-after.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright'

const own=['a.today','[data-look]','[data-again]','[data-listen]','[data-town]','[data-sources]']
// The page is measured without the way to the code and with one, whatever src/code.ts says.
const repository='https://github.com/flyryan/aatf-2026-ai-year-in-review'
const says=url=>({name:'code',enforce:'pre',transform(text,id){
  if(!id.split('?')[0].endsWith('/src/code.ts'))return
  const now=text.replace(/(export const code:string=)'[^']*'/,(_,a)=>a+JSON.stringify(url));assert.ok(now.includes(JSON.stringify(url)));return now
}})
const sizes=process.env.SIZES?.split(' ')??['375x667','390x844','550x950','844x390',
  // The same phones with the bars of their browser, the smallest and the widest ones, tablets, desks.
  '375x553','390x664','430x739','360x560','320x568','320x460','667x331','667x375','740x360','844x340','932x430','568x320',
  '768x1024','820x1106','744x1133','1024x768','1080x1080','1080x1920','1280x650','1280x720','1366x650','1600x900','1920x888','2520x1080']
const room=JSON.parse(readFileSync('art/ending/dawn/room.json','utf8')),box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
// In the painting's thousand units.
const keep=kind=>({'his face':kind==='wide'?box(545,165,275,235):box(535,160,265,245),'the picture on the monitor':room.monitor.opening,'the page':room.pad[kind].corners})

for(const url of ['',repository])test('every way on is there at the end, within reach, and none lies over what one looks at, '+(url?'the code too':'and nothing leads to the code'),{timeout:300000},async()=>{
  const ways=url?[...own,'[data-code]']:own,without=[]
  const server=await createServer({plugins:[says(url)],server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error',cacheDir:'node_modules/.vite-after'+(url?'-code':'')})
  await server.listen()
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}),wrong=[]
  try{
    const html=readFileSync('december.html','utf8').replace(/<script type="module"[^>]*><\/script>/,'')
    for(const touch of [true,false]){
      const mine=sizes.filter(s=>touch===(Math.min(...s.split('x').map(Number))<500))
      if(!mine.length)continue
      const page=await browser.newPage(touch?{hasTouch:true,isMobile:true,deviceScaleFactor:2}:{})
      page.on('pageerror',e=>wrong.push(e.message))
      await page.route('**/stage.html',r=>r.fulfill({contentType:'text/html',body:html}))
      await page.setViewportSize({width:800,height:600});await page.goto(server.resolvedUrls.local[0]+'stage.html')
      await page.evaluate(async()=>{
        const [{after},{framed}]=await Promise.all(['after','dawn'].map(f=>import('/src/ending/'+f+'/index.ts')))
        document.body.classList.remove('loading');
        // As the player leaves its own bar at the end.
        for(const [id,on] of [['bar',1],['poster',0],['play',0],['again',0],['replay',1]])document.getElementById(id).hidden=!on
        document.body.dataset.state='end';window.framed=framed
        after({linger:()=>true,visit:async()=>{}},{length:400,credits:50});await document.fonts.ready
      })
      const code=await page.evaluate(()=>[...document.querySelectorAll('#after ul:last-of-type>li')].slice(3).map(e=>{const {href,target,rel,textContent}=e.querySelector('a');return {href,target,rel,textContent}}))
      assert.deepEqual(code,url?[{href:url,target:'_blank',rel:'noopener noreferrer',textContent:'Code on GitHub (opens in a new tab)'}]:[])
      for(const size of mine){
        const [width,height]=size.split('x').map(Number)
        await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(go=>setTimeout(go,400)))
        const [form,faults,left]=await page.evaluate(([ways,keeps])=>{
          const w=innerWidth,h=innerHeight,faults=[],[x,y,W,H]=framed(60,w,h),end=document.getElementById('after')
          const at=e=>e.getBoundingClientRect(),own=ways.map(s=>[s,end.querySelector(s)]),film=[...document.querySelectorAll('#modes button,#position,#challenge')].map(e=>[e.id,e])
          const apart=(b,shape)=>{
            // Two convex shapes are apart if an edge of one of them has the other one wholly outside.
            const a=[[b.left,b.top],[b.right,b.top],[b.right,b.bottom],[b.left,b.bottom]]
            return [[a,shape],[shape,a]].some(([p,q])=>p.some(([x,y],i)=>{const [u,v]=p[(i+1)%p.length];return q.every(([s,t])=>(u-x)*(t-y)-(v-y)*(s-x)<=.5)}))
          }
          own.forEach(([name,e],i)=>{
            const b=at(e)
            if(e.hidden&&name==='[data-code]')return
            if(!b.width||!b.height||getComputedStyle(e).visibility!=='visible')return faults.push(name+' is not there')
            if(b.width<44||b.height<43.9)faults.push(name+' is only '+b.width.toFixed()+' x '+b.height.toFixed())
            if(b.left<0||b.top<0||b.right>w||b.bottom>h)faults.push(name+' is cut off')
            if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)faults.push(name+' is too small for its words')
            for(const [u,v] of [[.5,.5],[.1,.2],[.9,.2],[.1,.8],[.9,.8]])if(!e.contains(document.elementFromPoint(b.left+u*b.width,b.top+v*b.height)))faults.push(name+' cannot be tapped everywhere')
            for(const [other,o] of [...own.slice(i+1),...film]){const c=at(o);if(c.width&&Math.min(b.right,c.right)-Math.max(b.left,c.left)>1&&Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top)>1)faults.push(name+' lies over '+other)}
            for(const [what,shape] of Object.entries(keeps[w/h>=1.01?'wide':'tall']))if(!apart(b,shape.map(([X,Y])=>[(X-x)/W*w,(Y-y)/H*h])))faults.push(name+' lies over '+what)
          })
          return [(end.className||'on the wall')+' '+end.style.getPropertyValue('--size'),[...new Set(faults)],Boolean(end.querySelector('[data-code]')?.hidden)]
        },[ways,{wide:keep('wide'),tall:keep('tall')}])
        if(left)without.push(size)
        if(process.env.SIZES||process.env.SHOW)console.log(size,form,faults.join(', '))
        if(process.env.SHOW)await page.screenshot({path:process.env.SHOW+'/'+size+(url?'-code':'')+'.png'})
        wrong.push(...faults.map(f=>size+' ('+form+'): '+f))
      }
      await page.close()
    }
  }finally{await browser.close();await server.close()}
  assert.deepEqual(wrong,[])
  // The two smallest windows of an old phone have no room for the code beside the others.
  assert.deepEqual(without,url?sizes.filter(s=>['320x460','568x320'].includes(s)):[])
})
