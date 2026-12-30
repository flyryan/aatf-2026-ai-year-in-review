// Tests the two stations by themselves, on a machine with a graphics card:
//   node --experimental-strip-types art/ending/year/check.mjs
//   node --experimental-strip-types art/ending/year/check.mjs
// 0. Every text can be read long enough. 1. A jump shows the same picture as playing there. 2. The stills for reduced
// motion are complete. 3. The address stands where addressAt says. 4. Nothing
// jumps between two pictures. 5. Everything is given back to the card.
// 6. Type sent in strips stands as it was painted. In WebKit
// (last word `webkit`) 4 is left out: it is long.
// A width among the words (1280, 590, 1680, 1024, 960, 390, 1920, 844) tests that size alone.
// 390x664 is a phone whose browser shows its bars, 960x1280 an upright tablet.
import {createServer} from 'vite'
import {chromium,webkit} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const which=process.argv.includes('webkit')?webkit:chromium,out='working/ending/build/names/check/'
mkdirSync(out,{recursive:true})
const {lasts}=await import('../../../src/ending/timing.ts'),{roll}=await import('../../../src/ending/names/cards.ts'),last=lasts.names
const only=process.argv.slice(2).map(Number).filter(Boolean)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html','src/ending/year/look.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await which.launch(which===chromium?{channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']}:{})
let failed=0
const say=(ok,text)=>{if(!ok)failed++;console.log((ok?'ok      ':'FAILED  ')+text)}
// 0. How long each text can be read. A card is whole when its light has run out
// to the edge of the type, and it counts until it begins to go.
{
  const {cards,plan,turn}=await import('../../../src/ending/names/cards.ts'),{times}=await import('../../../src/ending/year/signs.ts')
  // From one change to the next. A card that comes a little early gains by it.
  let end=0;const ends=plan.map(([,long])=>end+=long),from=i=>i?ends[i-1]:0,to=i=>ends[i]
  cards.forEach((c,i)=>{
    let n=0;for(let t=from(i)-.5;t<to(i);t+=.01){const {show,gone}=turn(c,t);if(show>=.67&&gone<.15)n+=.01}
    say(n/(to(i)-from(i))>=.85,'card '+c.id+': readable for '+n.toFixed(2)+' s of '+(to(i)-from(i)).toFixed(1)+', '+(n/(to(i)-from(i))*100).toFixed(0)+' %')
  })
  let both=0;for(let t=0;t<last;t+=.004)if(cards.filter(c=>{const {show,gone}=turn(c,t);return show>0&&gone<1}).length>1)both++
  say(!both,'never two cards at once')
  // The two over the towers are few words, and stand from one chord to the next.
  const need={source:5.5,made:2.8,released:2.2}
  for(const [name,[a,b,c]] of Object.entries(times)){const n=c-(a+.742*(b-a));say(n>=need[name]-.005,'sign '+name+': whole for '+n.toFixed(2)+' s')}
}
try{
  for(const id of ['year','names'])for(const [w,h] of [[1280,720],[590,1280],[1680,720],[1024,768],[960,1280],[390,664],[1920,950],[844,390]].filter(([w])=>!only.length||only.includes(w))){
    const page=await browser.newPage({viewport:{width:900,height:900}}),wrong=[],name=id+' '+w+'x'+h
    page.on('pageerror',e=>wrong.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))wrong.push(m.text().slice(0,400)+' '+(m.location().url??''))})
    page.on('response',r=>{if(r.status()>=400)wrong.push(r.status()+' '+r.url())})
    // Counts what the card has to keep.
    await page.addInitScript(()=>{
      const p=WebGL2RenderingContext.prototype,kept=window.kept={}
      for(const what of ['Texture','Buffer','Framebuffer','Renderbuffer','Program','VertexArray']){
        kept[what]=0;const make=p['create'+what],drop=p['delete'+what]
        p['create'+what]=function(...a){kept[what]++;return make.apply(this,a)}
        p['delete'+what]=function(x){if(x)kept[what]--;return drop.call(this,x)}
      }
    })
    await page.goto(server.resolvedUrls.local[0]+'src/ending/year/look.html?id='+id+'&w='+w+'&h='+h)
    await page.waitForFunction(()=>window.begin,null,{timeout:120000})
    await page.evaluate(()=>window.begin(0))
    const shot=async(t,low=false)=>Buffer.from(await page.evaluate(async({t,id,low})=>{
      window.credits.frameAt(window.at[id]+t,low)
      return document.getElementById('c').toDataURL('image/png').split(',')[1]
    },{t,id,low}),'base64')
    const hash=b=>createHash('sha1').update(b).digest('hex')
    // 1.
    const long=lasts[id],times=Array.from({length:17},(_,i)=>+(long*(i+.37)/17).toFixed(3)),played=[]
    for(const t of times)played.push(hash(await shot(t)))
    const mixed=times.map((_,i)=>(i*7)%17);let other=[]
    for(const i of mixed)if(hash(await shot(times[i]))!==played[i])other.push(times[i])
    say(!other.length,name+': 17 jumps show the played pictures'+(other.length?', other at '+other.join(' '):''))
    // 2.
    const stills=await page.evaluate(id=>window.credits.places.find(p=>p.id===id).station.stills.map(s=>[...s]),id),cells=[]
    for(const [from] of stills)cells.push(await sharp(await shot(from+.01,true)).resize(w>h?480:200).toBuffer())
    const cw=w>h?480:200,ch=Math.round(cw*h/w)
    await sharp({create:{width:cw*cells.length,height:ch,channels:3,background:'#000'}}).composite(cells.map((input,i)=>({input,left:i*cw,top:0}))).jpeg().toFile(out+'low-'+id+'-'+w+'.jpg')
    // 3. The gold of the address, seen in the picture.
    for(const t of id==='year'?[7,9.4,11]:[last-3.8,last-2.4,last-1]){
      const box=await page.evaluate(async({t,w,h,before})=>(await import('/src/ending/year/address.ts')).addressAt(t+before,w,h),{t,w,h,before:id==='names'?lasts.year:0})
      if(!box){say(false,name+' at '+t+': no place for the address');continue}
      const {data,info}=await sharp(await shot(t)).removeAlpha().raw().toBuffer({resolveWithObject:true})
      let x0=w,x1=0,y0=h,y1=0
      for(let y=Math.max(0,Math.floor((box.y-box.height*.8)*h));y<(box.y+box.height*.8)*h;y++)for(let x=0;x<w;x++){
        const i=3*(y*info.width+x);if(data[i]>200&&data[i+1]>140&&data[i+2]<150&&data[i]-data[i+2]>90){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      }
      const off=[(x0+x1)/2/w-box.x,(y0+y1)/2/h-box.y,(x1-x0)/w-box.width]
      say(Math.abs(off[0])<.012&&Math.abs(off[1])<.02&&Math.abs(off[2])<.04,name+' at '+t+': address off by '+off.map(v=>(v*100).toFixed(1)+' %').join(', ')+' (middle x, middle y, width)')
    }
    const shown=id==='year'?[8,11,23.4,25,27.6]:[3,9,15,18.4,...[.2,.4,.6,.8].map(k=>+(roll.from+k*(roll.to-roll.from)).toFixed(2)),last-3]
    // The type keeps clear of the edges of the picture. Below it are lit windows.
    const tight=[]
    for(const t of shown){
      const {data}=await sharp(await shot(t)).removeAlpha().raw().toBuffer({resolveWithObject:true}),mx=Math.round(w*.025),my=Math.round(h*.02)
      // The red circle is no type. It may come nearer, but stays whole.
      const rim=Math.ceil(w*.005),red=i=>data[i]-data[i+1]>80&&data[i+2]<110
      let lit=0,top=h,bottom=0
      for(let y=0;y<h*(id==='year'?.36:.62);y++)for(let x=0;x<w;x++)if(y<my||x<mx||x>=w-mx){const i=3*(y*w+x);if(Math.max(data[i],data[i+1],data[i+2])>150&&(x<rim||x>=w-rim||!red(i))){lit++;top=Math.min(top,y);bottom=Math.max(bottom,y)}}
      if(lit>w*h*2e-5)tight.push(t+' ('+lit+' points, '+Math.round(top/h*100)+' to '+Math.round(bottom/h*100)+' % down)')
    }
    say(!tight.length,name+': type clear of the edges'+(tight.length?', not at '+tight.join(', '):''))
    // No sheet of type ends in the middle of a letter: around it all is clear.
    const cut=await page.evaluate(async({id,w,h})=>{
      const edge=c=>{const {width:W,height:H}=c,d=c.getContext('2d').getImageData(0,0,W,H).data;for(let y=0;y<H;y++)for(let x=0;x<W;x+=y&&y<H-1?W-1||1:1)if(d[(y*W+x)*4+3]>40)return true;return false}
      const load=async n=>{const i=new Image();i.src='/'+n;await i.decode();return i},badge=await load('brand/aatf.webp')
      if(id==='year'){const {signs}=await import('/src/ending/year/signs.ts'),{paintSign}=await import('/src/ending/year/letters.ts');return Object.entries(signs(w<h,badge)).filter(([,s])=>edge(paintSign(s,800).canvas)).map(([n])=>n)}
      const {cards,paintCard}=await import('/src/ending/names/cards.ts'),out=[];for(const c of cards){const work=paintCard(c,w,h,{badge,logo:badge,makers:{OpenAI:badge,Anthropic:badge}},true);let n=work.next();while(!n.done)n=work.next();if(edge(n.value.canvas))out.push(c.id)}
      return out
    },{id,w,h})
    say(!cut.length,name+': nothing painted is cut off'+(cut.length?', but '+cut.join(', '):''))
    // 6. Type goes to the card in strips while a station is prepared, and whole
    // after a change of size. Both must come out the same.
    {
      const texts=shown,strips=[],differs=[]
      for(const t of texts)strips.push(await sharp(await shot(t)).removeAlpha().raw().toBuffer())
      await page.evaluate(([w,h])=>{window.credits.resize(w+8,h);window.credits.frameAt(window.at.names+1);window.credits.frameAt(window.at.year+1);window.credits.resize(w,h)},[w,h])
      for(const [i,t] of texts.entries()){const b=await sharp(await shot(t)).removeAlpha().raw().toBuffer();let sum=0;for(let k=0;k<b.length;k++)sum+=Math.abs(b[k]-strips[i][k]);if(sum/b.length>.4)differs.push(t+' ('+(sum/b.length).toFixed(1)+')')}
      say(!differs.length,name+': type sent in strips is the type as painted'+(differs.length?', not at '+differs.join(', '):''))
    }
    // 4. How much changes from one thirtieth to the next. A jump stands out
    // from the pictures around it.
    if(w===1280&&which===chromium){
      const change=await page.evaluate(async({id,long})=>{
        const c=document.getElementById('c'),s=new OffscreenCanvas(160,90),x=s.getContext('2d',{willReadFrequently:true}),all=[];let before
        for(let i=0;i<long*30;i++){
          window.credits.frameAt(window.at[id]+i/30);x.drawImage(c,0,0,160,90);const d=x.getImageData(0,0,160,90).data
          if(before){let sum=0;for(let k=0;k<d.length;k+=4)sum+=Math.abs(d[k]-before[k])+Math.abs(d[k+1]-before[k+1])+Math.abs(d[k+2]-before[k+2]);all.push(sum/(160*90*3))}
          before=d
        }
        return all
      },{id,long})
      const jumps=change.map((v,i)=>{const near=[-3,-2,-1,1,2,3].map(k=>change[i+k]).filter(v=>v!==undefined).sort((a,b)=>a-b);return {t:(i+1)/30,v,k:v/(near[Math.floor(near.length/2)]+.35)}}).filter(j=>j.k>2.2)
      say(!jumps.length,name+': no jump between pictures'+jumps.map(j=>', '+j.t.toFixed(2)+' s ('+j.k.toFixed(1)+' times its neighbours)').join(''))
      writeFileSync(out+'change-'+id+'.json',JSON.stringify(change.map(v=>+v.toFixed(3))))
    }
    // 5. Built, drawn and dropped again and again, as the hall does it. What the
    // card keeps after that must not grow.
    const rounds=await page.evaluate(async({id,long})=>{
      const c=window.credits,p=c.places.find(p=>p.id===id),r=c.renderer,all=[]
      for(let i=0;i<4;i++){
        if(!p.ready)await c.ready(window.at[id])
        for(const k of [.1,.5,.9])c.frameAt(window.at[id]+long*k)
        const full={...window.kept};c.drop(p);all.push({full,left:{...window.kept,geometries:r.info.memory.geometries,textures:r.info.memory.textures}})
      }
      return all
    },{id,long})
    const [first,...later]=rounds.map(x=>JSON.stringify(x.left)),less=rounds[0].full.Texture>rounds[0].left.Texture&&rounds[0].full.Buffer>rounds[0].left.Buffer
    say(less&&later.every(x=>x===first),name+': dropped four times, the card keeps '+(later.every(x=>x===first)?first:[first,...later].join(' then ')))
    // The same when somebody jumps on while a station is still being prepared:
    // the work stops at any step, and the station is disposed of.
    const half=await page.evaluate(async({id})=>{
      const c=window.credits,r=c.renderer,{make}=await import('/src/ending/'+id+'/index.ts'),out=[]
      const count=()=>JSON.stringify({...window.kept,geometries:r.info.memory.geometries,textures:r.info.memory.textures}),before=count()
      for(let n=1;n<400;n+=7){
        const s=make(c.kit),work=s.prepare();let k=0,over=false
        while(k<n){const next=work.next();if(next.done){over=true;break}if(next.value==='wait')await new Promise(go=>setTimeout(go,1));else k++}
        work.return();s.dispose();await new Promise(go=>setTimeout(go,20))
        out.push([n,over,count()]);if(over)break
      }
      return {before,out}
    },{id})
    const more=half.out.filter(x=>x[2]!==half.before)
    say(!more.length&&half.out.length>5,name+': stopped at '+half.out.filter(x=>!x[1]).length+' places of its preparation, the card keeps '+(more.length?more.slice(0,4).map(x=>x[0]+' steps '+x[2]).join(' | ')+' instead of '+half.before:'nothing of it'))
    say(!wrong.length,name+': no warning'+(wrong.length?', '+[...new Set(wrong)].join(' | '):''))
    await page.close()
  }
}finally{await browser.close();await server.close()}
console.log(failed?failed+' failed':'all well');process.exitCode=failed?1:0
