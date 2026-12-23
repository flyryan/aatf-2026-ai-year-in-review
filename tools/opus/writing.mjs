// Bake the verified lines in art/opus/lines.json into handwriting ink masks.
//   node tools/opus/writing.mjs [--only hill,rain] [--specimen [line id]]
//   node tools/opus/writing.mjs --layout
// --layout publishes no picture. It places and draws the town's six scans again,
// stops unless they are the published ones, and writes down where each line is:
// public/opus/room/who.json for the companion, and in working/ every number
// with a map of which line owns each pixel.
// White is no ink, black is ink. Every line is drawn in a hand that really has
// its glyphs; a line no hand can write stops the build. Fonts are open licence
// (OFL or Apache), fetched from npm at pinned versions into working/.
import {chromium} from '@playwright/test'
import sharp from 'sharp'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {inflateSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
const fontDir=join(root,'working/opus/lines/fonts'),out=join(root,'public/opus'),art=join(root,'art/opus')
const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1].split(','):null
const specimen=process.argv.includes('--specimen')&&(process.argv[process.argv.indexOf('--specimen')+1]??'')
const layout=process.argv.includes('--layout'),town=['hill','home','roof','tree','water','moon'],proof=join(root,'working/opus/room/writers')
if(layout)mkdirSync(proof,{recursive:true})
const lines=JSON.parse(readFileSync(join(art,'lines.json'),'utf8'))

// package, version, family, licence, weights, scripts it may write
const FONTS=[
  ['homemade-apple','5.3.1','Homemade Apple',[400],'latin'],
  ['la-belle-aurore','5.3.1','La Belle Aurore',[400],'latin'],
  ['reenie-beanie','5.3.1','Reenie Beanie',[400],'latin'],
  ['nothing-you-could-do','5.3.1','Nothing You Could Do',[400],'latin'],
  ['caveat','5.3.1','Caveat',[400,700],'latin cyrillic'],
  ['kalam','5.3.1','Kalam',[300,400],'latin devanagari'],
  ['shadows-into-light','5.3.1','Shadows Into Light',[400],'latin'],
  ['dawning-of-a-new-day','5.3.1','Dawning of a New Day',[400],'latin'],
  ['league-script','5.3.1','League Script',[400],'latin'],
  ['mrs-saint-delafield','5.3.1','Mrs Saint Delafield',[400],'latin'],
  ['herr-von-muellerhoff','5.3.1','Herr Von Muellerhoff',[400],'latin'],
  ['pinyon-script','5.3.1','Pinyon Script',[400],'latin'],
  ['unifrakturcook','5.3.1','UnifrakturCook',[700],'blackletter'],
  ['cedarville-cursive','5.3.1','Cedarville Cursive',[400],'latin'],
  ['over-the-rainbow','5.3.1','Over the Rainbow',[400],'latin'],
  ['zeyada','5.3.1','Zeyada',[400],'latin'],
  ['covered-by-your-grace','5.3.1','Covered By Your Grace',[400],'latin'],
  ['just-me-again-down-here','5.3.1','Just Me Again Down Here',[400],'latin'],
  ['waiting-for-the-sunrise','5.3.1','Waiting for the Sunrise',[400],'latin'],
  ['meddon','5.3.1','Meddon',[400],'latin'],
  ['mr-de-haviland','5.3.1','Mr De Haviland',[400],'latin'],
  ['rouge-script','5.3.1','Rouge Script',[400],'latin'],
  ['jim-nightshade','5.3.1','Jim Nightshade',[400],'latin'],
  ['fondamento','5.3.1','Fondamento',[400],'latin'],
  ['italianno','5.3.1','Italianno',[400],'latin'],
  ['kristi','5.3.1','Kristi',[400],'latin'],
  ['ruthie','5.3.1','Ruthie',[400],'latin'],
  ['petit-formal-script','5.3.1','Petit Formal Script',[400],'latin'],
  ['mansalva','5.3.1','Mansalva',[400],'latin greek'],
  ['marck-script','5.3.1','Marck Script',[400],'latin cyrillic'],
  ['bad-script','5.3.1','Bad Script',[400],'cyrillic'],
  ['klee-one','5.3.2','Klee One',[400,600],'japanese greek chinese'],
  ['yomogi','5.3.2','Yomogi',[400],'japanese'],
  ['zen-kurenaido','5.3.2','Zen Kurenaido',[400],'japanese greek'],
  ['yuji-syuku','5.3.2','Yuji Syuku',[400],'japanese chinese'],
  ['ma-shan-zheng','5.3.2','Ma Shan Zheng',[400],'chinese'],
  ['long-cang','5.3.1','Long Cang',[400],'chinese'],
  ['zhi-mang-xing','5.3.1','Zhi Mang Xing',[400],'chinese'],
  ['liu-jian-mao-cao','5.3.1','Liu Jian Mao Cao',[400],'chinese'],
  ['lxgw-wenkai-tc','5.3.2','LXGW WenKai TC',[400,700],'chinese greek'],
  ['nanum-pen-script','5.3.1','Nanum Pen Script',[400],'korean'],
  ['nanum-brush-script','5.3.1','Nanum Brush Script',[400],'korean'],
  ['gulzar','5.3.1','Gulzar',[400],'persian'],
  ['noto-nastaliq-urdu','5.3.1','Noto Nastaliq Urdu',[400],'persian'],
  ['aref-ruqaa','5.3.1','Aref Ruqaa',[400],'arabic'],
  ['playpen-sans-arabic','5.3.1','Playpen Sans Arabic',[400],'arabic'],
  ['tillana','5.3.1','Tillana',[400],'devanagari'],
  ['amita','5.3.1','Amita',[400],'devanagari'],
  ['solitreo','5.3.1','Solitreo',[400],'hebrew'],
  ['kavivanar','5.3.1','Kavivanar',[400],'tamil'],
  ['galada','5.3.1','Galada',[400],'bengali'],
].map(([pkg,version,family,weights,scripts])=>({pkg,version,family,weights,scripts:scripts.split(' ')}))

// For licence files that don't name the copyright holder; from the font's own name table.
const OWNER={'homemade-apple':'Copyright (c) 2010 by Font Diner, Inc.'}
const SCRIPT={zh:'chinese',lzh:'chinese',ja:'japanese',ko:'korean',ru:'cyrillic',uk:'cyrillic',bg:'cyrillic',sr:'cyrillic',
  fa:'persian',ur:'persian',ar:'arabic',he:'hebrew',yi:'hebrew',hi:'devanagari',sa:'devanagari',mr:'devanagari',
  el:'greek',grc:'greek',ta:'tamil',bn:'bengali'}
const scriptOf=l=>SCRIPT[l.lang.split('-')[0]]??'latin'

for(const f of FONTS){
  const d=join(fontDir,f.pkg)
  if(!existsSync(join(d,'package.json'))){
    mkdirSync(d,{recursive:true})
    const url=`https://registry.npmjs.org/@fontsource/${f.pkg}/-/${f.pkg}-${f.version}.tgz`
    const tgz=Buffer.from(await (await fetch(url)).arrayBuffer())
    execFileSync('tar',['xz','-C',d,'--strip-components','1'],{input:tgz})
  }
  const p=JSON.parse(readFileSync(join(d,'package.json'),'utf8'))
  if(p.version!==f.version)throw Error(`${f.pkg} is ${p.version}, expected ${f.version}`)
  if(!/^(OFL-1\.1|Apache-2\.0)$/.test(p.license))throw Error(`${f.pkg} licence ${p.license}`)
  f.licence=p.license
}

// The characters a font file really holds, read from its cmap table. Asking the
// browser isn't enough: it quietly borrows missing glyphs from the system.
function glyphs(file){
  const b=readFileSync(file),set=new Set()
  if(b.toString('latin1',0,4)!=='wOFF')throw Error('Not a WOFF: '+file)
  for(let i=0,n=b.readUInt16BE(12);i<n;i++){
    const e=44+i*20;if(b.toString('latin1',e,e+4)!=='cmap')continue
    const at=b.readUInt32BE(e+4),size=b.readUInt32BE(e+8),full=b.readUInt32BE(e+12)
    const raw=b.subarray(at,at+size),t=size<full?inflateSync(raw):raw
    for(let k=0,m=t.readUInt16BE(2);k<m;k++){
      const o=t.readUInt32BE(4+k*8+4),format=t.readUInt16BE(o)
      if(format===4){
        const c=t.readUInt16BE(o+6)/2,ends=o+14,starts=ends+c*2+2,deltas=starts+c*2,offs=deltas+c*2
        for(let j=0;j<c;j++){
          const a=t.readUInt16BE(starts+j*2),z=t.readUInt16BE(ends+j*2),d=t.readUInt16BE(deltas+j*2),r=t.readUInt16BE(offs+j*2)
          for(let ch=a;ch<=z&&ch<0xffff;ch++){
            let g=ch;if(r){const q=offs+j*2+r+(ch-a)*2;g=q+1<t.length?t.readUInt16BE(q):0;if(!g)continue}
            if((g+d)%65536)set.add(ch)
          }
        }
      }else if(format===12)for(let j=0,c=t.readUInt32BE(o+12);j<c;j++){
        const q=o+16+j*12,a=t.readUInt32BE(q),z=t.readUInt32BE(q+4),g=t.readUInt32BE(q+8)
        for(let ch=a;ch<=z;ch++)if(g+ch-a)set.add(ch)
      }
    }
  }
  return set
}
for(const f of FONTS){
  const d=join(fontDir,f.pkg,'files');f.has=new Set()
  for(const n of readdirSync(d))if(n.endsWith(`-${f.weights[0]}-normal.woff`))for(const c of glyphs(join(d,n)))f.has.add(c)
}
const missing=(f,text)=>[...new Set(text)].filter(c=>!/[\s\u200c\u200d]/.test(c)&&!f.has.has(c.codePointAt(0)))

const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage()
page.on('pageerror',e=>{throw e})
await page.route('http://hands.local/**',r=>{
  const p=new URL(r.request().url()).pathname
  if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'+
    FONTS.flatMap(f=>f.weights.map(w=>`<link rel=stylesheet href="/${f.pkg}/${w}.css">`)).join('')})
  const file=join(fontDir,p)
  if(!existsSync(file))return r.fulfill({status:404,body:''})
  return r.fulfill({path:file,contentType:p.endsWith('.css')?'text/css':'font/woff2',headers:{'access-control-allow-origin':'*'}})
})
await page.goto('http://hands.local/',{waitUntil:'load'})

// ---- in the page -----------------------------------------------------------
await page.evaluate(()=>{
  const T=window.T={}
  T.load=(family,weight,text)=>document.fonts.load(`${weight} 60px "${family}"`,text)
  // Ink box and advance at 100px, measured on real pixels.
  const m=document.createElement('canvas');const mg=m.getContext('2d',{willReadFrequently:true})
  T.measure=(o)=>{
    mg.font=`${o.weight} 100px "${o.family}"`;mg.direction=o.dir
    const w=Math.ceil(mg.measureText(o.text).width)+300;m.width=w;m.height=500
    mg.font=`${o.weight} 100px "${o.family}"`;mg.direction=o.dir;mg.textAlign='left';mg.textBaseline='alphabetic';mg.fillStyle='#000'
    mg.fillText(o.text,150,280)
    const d=mg.getImageData(0,0,w,500).data
    let l=w,r=0,ink=0;const rows=new Float64Array(500)
    for(let y=0;y<500;y++)for(let x=0;x<w;x++){const a=d[(y*w+x)*4+3];if(a>40){if(x<l)l=x;if(x>r)r=x;rows[y]+=a/255;ink+=a/255}}
    // body: the band holding the middle 76% of the ink, the x-height of any script
    let t=0,b=499;while(!rows[t])t++;while(!rows[b])b--
    let s=0,p=t,q=b;for(let y=t;y<=b;y++){s+=rows[y];if(s<ink*.12)p=y;if(s<ink*.88)q=y}
    return{left:l-150,right:r+1-150,top:280-t,bottom:b+1-280,bodyTop:280-p,bodyBottom:q-280,ink}
  }
  T.make=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;const k=e.getContext('2d',{willReadFrequently:true});k.fillStyle='#fff';k.fillRect(0,0,w,h);T.g=k;T.w=w;T.h=h}
  // Draw a run of items. Each: text, family, weight, size, x, y (baseline), sx, skew, rot, pen (extra stroke width px), dir
  const put=(k,o,dx,dy,erase)=>{
    k.save();k.translate(o.x+dx,o.y+dy);k.rotate(o.rot||0);k.transform(o.sx||1,0,-(o.skew||0),1,0,0)
    k.font=`${o.weight} ${o.size}px "${o.family}"`;k.direction=o.dir;k.textAlign='left';k.textBaseline='alphabetic'
    k.fillStyle=k.strokeStyle=o.tint||'#000';k.lineJoin=k.lineCap='round'
    if(erase){k.lineWidth=o.erase*2+o.pen;k.strokeStyle='#fff';k.strokeText(o.text,-o.left,0);k.restore();return}
    k.fillText(o.text,-o.left,0);if(o.pen>0){k.lineWidth=o.pen;k.strokeText(o.text,-o.left,0)}
    k.restore()
  }
  // From the bottom row up, so that where rows overlap the seam overlaps the same way.
  T.draw=(items,wrap)=>{
    const rows=[...new Set(items.map(o=>o.row))].sort((a,b)=>b-a)
    for(const dy of wrap?[T.h,0,-T.h]:[0])for(const r of rows){
      const own=items.filter(o=>o.row===r)
      if(own[0].erase)for(const dx of wrap?[-T.w,0,T.w]:[0])for(const o of own)put(T.g,o,dx,dy,true)
      for(const dx of wrap?[-T.w,0,T.w]:[0])for(const o of own)put(T.g,o,dx,dy)
    }
  }
  // Coverage of one item over its own row box, for evening out pens
  T.coverage=(o,pitch)=>{
    const w=Math.ceil(o.width)+40,h=Math.ceil(pitch*4);m.width=w;m.height=h
    put(mg,{...o,x:20,y:h/2,rot:0},0,0)
    const d=mg.getImageData(0,0,w,h).data;let s=0;for(let i=3;i<d.length;i+=4)s+=d[i]
    return s/255/(o.width*pitch)
  }
  T.pixels=()=>{const d=T.g.getImageData(0,0,T.w,T.h).data,n=T.w*T.h,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=d[i*4]
    let s='';for(let i=0;i<n;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
  // The same drawing with each item in a colour of its own: which item owns each
  // pixel, counted from 1. Soft edges and bare paper are 0.
  T.owners=(items,wrap)=>{
    const tint=i=>(i*2654435761>>>8)&0xffffff,which=new Map(items.map((_,i)=>[tint(i+1),i+1]))
    T.make(T.w,T.h);T.draw(items.map((o,i)=>({...o,tint:'#'+tint(i+1).toString(16).padStart(6,'0')})),wrap)
    const d=T.g.getImageData(0,0,T.w,T.h).data,n=T.w*T.h,u=new Uint8Array(n)
    for(let i=0;i<n;i++)u[i]=which.get(d[i*4]<<16|d[i*4+1]<<8|d[i*4+2])??0
    let s='';for(let i=0;i<n;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
})

// ---- hands -----------------------------------------------------------------
const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0}
const hands=new Map()
for(const l of lines){
  const script=scriptOf(l),ok=[]
  for(const f of FONTS){
    if(!f.scripts.includes(l.hand??script))continue
    if(missing(f,l.text).length)continue
    for(const weight of f.weights){
      await page.evaluate(([a,b,c])=>T.load(a,b,c),[f.family,weight,l.text])
      const m=await page.evaluate(o=>T.measure(o),{text:l.text,family:f.family,weight,dir:l.dir})
      ok.push({family:f.family,weight,m})
    }
  }
  if(!ok.length)throw Error(`No hand can write ${l.id}: ${l.text}`)
  hands.set(l.id,ok)
}
const by=(...about)=>lines.filter(l=>about.includes(l.about))

// Deal lines and hands evenly: least used first, then by a seeded shuffle.
function dealer(pool,r){
  const used=new Map(pool.map(l=>[l.id,0])),pens=new Map()
  const last=[]
  let next
  const deal=want=>{
    const pick=pool.find(l=>l.id===want)??pool.map(l=>[used.get(l.id)+(last.includes(l.id)?50:0)+r()*.9,l]).sort((a,b)=>a[0]-b[0])[0][1]
    const h=hands.get(pick.id).map(h=>[(pens.get(pick.id+h.family)??0)*4+(pens.get(h.family)??0)+r()*1.5,h]).sort((a,b)=>a[0]-b[0])[0][1]
    return next={line:pick,hand:h}
  }
  // peek offers a line, or the one asked for; keep counts it as used; pass holds it back for a later row
  const mark=id=>{last.push(id);if(last.length>Math.min(6,pool.length-1))last.shift()}
  return{peek:deal,pass:()=>mark(next.line.id),keep:()=>{
    const{line,hand}=next;used.set(line.id,used.get(line.id)+1);mark(line.id)
    pens.set(hand.family,(pens.get(hand.family)??0)+1);pens.set(line.id+hand.family,(pens.get(line.id+hand.family)??0)+1)
  }}
}
const UPRIGHT=new Set(['chinese','japanese','korean','hebrew','arabic','persian','devanagari','tamil','bengali'])
function item({line,hand},pitch,r,{body=.44,tall=1.25,skew=.12}={}){
  const m=hand.m,s=scriptOf(line),dense=s==='chinese'||s==='japanese'||s==='korean'
  // The size is set by the body of the letters, and capped so tall loops don't
  // run through the rows above and below.
  const size=Math.min(pitch*(dense?.74:body)/(m.bodyTop+m.bodyBottom),pitch*(dense?.94:tall)/(m.top+m.bottom))*100*(.95+r()*.1)
  const k=size/100,mid=(m.bodyTop-m.bodyBottom)/2*k
  return{id:line.id,text:line.text,family:hand.family,weight:hand.weight,dir:line.dir,size,left:m.left*k,width:(m.right-m.left)*k,mid,
    sx:1,skew:(r()*2-1)*(UPRIGHT.has(s)?skew*.35:skew),rot:0,pen:0,m}
}
async function ink(o,pitch,target,max=.075){
  // Find the pen width that gives every line the same weight on the page.
  let lo=0,hi=o.size*max*(1+.6*(1-Math.min(1,(o.m.bodyTop+o.m.bodyBottom)/45)))
  const at=pen=>page.evaluate(([o,p])=>T.coverage(o,p),[{...o,pen},pitch])
  if(await at(0)>=target)return 0
  if(await at(hi)<=target)return hi
  for(let i=0;i<6;i++){const p=(lo+hi)/2;if(await at(p)<target)lo=p;else hi=p}
  return(lo+hi)/2
}
// Rows of writing that wrap round a tile in both directions.
async function rows(pool,{w,h,n,target,seed,gap=.5,body,tall,rot=.006,skew,max=.05,shift,erase=0}){
  const r=random(hash(seed)),deal=dealer(pool,r),pitch=h/n,items=[]
  for(let i=0;i<n;i++){
    const row=[];let sum=0
    // Keep dealing until the row is nearly full, passing over lines that would
    // leave it more than a little too long.
    for(let k=0;sum<w*.94&&k<60;k++){
      const o=item(deal.peek(),pitch,r,{body,tall,skew}),g=pitch*gap*(.8+r()*.5)
      if(sum+o.width+g>w*(1.1+k*.004)){deal.pass();continue}
      deal.keep();row.push([o,g]);sum+=o.width+g
    }
    // If a hole is left, fill it with whichever line fits it best.
    if(sum<w*.94&&pool.length>4){
      const g=pitch*gap,room=w-sum-g,fits=[]
      for(const line of pool)if(!row.some(([o])=>o.id===line.id))for(const hand of hands.get(line.id)){
        const o=item({line,hand},pitch,r,{body,tall,skew});fits.push([Math.abs(o.width-room)+r()*20,o])
      }
      const best=fits.sort((a,b)=>a[0]-b[0])[0][1]
      if(best.width<room+w*.1){row.push([best,g]);sum+=best.width+g}
    }
    // Fit the row to the tile exactly, mostly in the gaps and a little in the hand.
    const width=row.reduce((s,[o])=>s+o.width,0),gaps=sum-width
    const sx=Math.max(.8,Math.min(1.12,(w-gaps)/width)),g=(w-width*sx)/gaps
    let x=(shift?shift(i):r())*w
    for(const[o,q]of row){
      o.sx=sx;o.rot=(r()*2-1)*rot;o.x=x%w;o.y=(i+.5)*pitch+o.mid+(r()*2-1)*pitch*.05
      o.row=i;o.erase=erase;o.pen=await ink(o,pitch,target*(.88+r()*.24),max);x+=o.width*sx+q*g;o.width*=sx;items.push(o)
    }
  }
  note(seed,items)
  return items
}
async function raster(w,h,items,wrap){
  await page.evaluate(([w,h])=>T.make(w,h),[w,h]);await page.evaluate(([i,w])=>T.draw(i,w),[items,wrap])
  const px=Buffer.from(await page.evaluate(()=>T.pixels()),'base64')
  if(layout){
    if(items.length>255)throw Error('Too many items to number in a byte')
    drawn={w,items,owner:Buffer.from(await page.evaluate(([i,w])=>T.owners(i,w),[items,wrap]),'base64')}
  }
  return px
}
let drawn
const laid=[]
const report=[],used=new Map()
// Note which lines and hands ended up in which picture.
const note=(tile,items)=>{used.set(tile,items.map(o=>[o.id,o.family??o.hand]))}
const inked=b=>{let s=0;for(const v of b)s+=255-v;return s/255/b.length}
async function save(name,px,w,h,quality=46,area=1,from=(x,y)=>[x,y]){
  const file=join(out,`writing-${name}.webp`),picture=sharp(px,{raw:{width:w,height:h,channels:1}}).webp({quality,effort:6,smartSubsample:false,preset:'drawing'})
  if(layout)return compare(name,px,w,await picture.toBuffer(),readFileSync(file),from)
  await picture.toFile(file)
  report.push({name,size:`${w}x${h}`,kb:Math.round(statSync(file).size/1024),ink:+(inked(px)/area*100).toFixed(1)})
}
// Is this drawing the published scan? Then its items are where the scan's lines are.
async function compare(name,px,w,again,published,from){
  const ink=await sharp(published).greyscale().raw().toBuffer(),n=w*w
  if(ink.length!==n)throw Error(`writing-${name}.webp is not ${w} pixels square`)
  let both=0,either=0,off=0
  for(let i=0;i<n;i++){const a=px[i]<128,b=ink[i]<128;both+=a&&b;either+=a||b;off+=Math.abs(px[i]-ink[i])}
  const row={name,bytes:again.equals(published)?'same file':'differs',overlap:+(both/either*100).toFixed(2),'mean difference':+(off/n).toFixed(2),lines:drawn.items.length}
  report.push(row)
  if(both/either<.9)throw Error(`The layout is not the one in writing-${name}.webp: ${JSON.stringify(row)}`)
  // Bend the map of owners the way the picture was bent.
  const own=Buffer.alloc(n),s=drawn.w
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const p=from(x,y);if(p)own[y*w+x]=drawn.owner[((Math.round(p[1])%s+s)%s)*s+(Math.round(p[0])%s+s)%s]}
  await sharp(own,{raw:{width:w,height:w,channels:1}}).png().toFile(join(proof,`owner-${name}.png`))
  laid.push({name,w,own,from:s,scan:createHash('sha256').update(published).digest('hex').slice(0,16),items:drawn.items})
}
// Readings of whole lines, where the one in lines.json leaves words out or adds one.
const READ={
  'hill-machado':'Silver hills, grey knolls','hill-yang':'Though they say Mount Tai is high',
  'hill-jito2':'Robes, they say, are hung to dry on heavenly Mount Kagu',
  'home-hafez':'The cottage of sorrows will one day be a rose garden; do not grieve','tree-muller':'By the well outside the gate'
}
// Everything is measured against the published image, 0 to 1, x right and y down,
// as it was before water and moon were bent. src/breakdown/who.ts bends it back.
async function writeLayout(){
  const ids=new Set(laid.flatMap(t=>t.items.map(o=>o.id))),shown=lines.filter(l=>ids.has(l.id)),at=new Map(shown.map((l,i)=>[l.id,i]))
  const whole=v=>Math.round(v*1e4),full={},tiles={}
  for(const{name,w,from,scan,items}of laid){
    const edge=(w-from)/2
    full[name]=items.map(o=>({id:o.id,family:o.family,weight:o.weight,row:o.row,x:(o.x+edge)/w,y:(o.y+edge)/w,size:o.size/w,width:(o.m.right-o.m.left)*o.size/100*o.sx/w,
      stretch:o.sx,rot:o.rot,skew:o.skew,pen:o.pen/w}))
    const boxes=items.map(o=>{
      const k=o.size/100,m=o.m,pen=o.pen/2,lean=[o.skew*m.top*k,-o.skew*m.bottom*k,0]
      // The box holds all the ink. The body is the band most of the ink is in: rows
      // run into each other, so it says which one a point belongs to.
      const left=Math.min(...lean)-pen,right=(m.right-m.left)*k*o.sx+Math.max(...lean)+pen,top=-m.top*k-pen,bottom=m.bottom*k+pen
      const x=(left+right)/2,y=(top+bottom)/2,c=Math.cos(o.rot),s=Math.sin(o.rot)
      return[at.get(o.id),whole((o.x+x*c-y*s+edge)/w),whole((o.y+x*s+y*c+edge)/w),whole((right-left)/w),whole((bottom-top)/w),whole(o.rot),
        whole(((m.bodyBottom-m.bodyTop)/2*k-y)/w),whole(((m.bodyTop+m.bodyBottom)/2*k+pen)/w)]
    })
    // Rows from one middle to the next
    const rows=new Set(items.map(o=>o.row)).size,middle=r=>items.find(o=>o.row===r).y-items.find(o=>o.row===r).mid
    tiles[name]={scan,row:whole((middle(rows-1)-middle(0))/(rows-1)/w),boxes}
  }
  writeFileSync(join(proof,'layout.json'),JSON.stringify(full,null,1)+'\n')
  const list=a=>'[\n'+a.map(v=>JSON.stringify(v)).join(',\n')+'\n]'
  mkdirSync(join(out,'room'),{recursive:true})
  writeFileSync(join(out,'room/who.json'),'{"note":"Made by tools/opus/writing.mjs --layout. The English readings are our own. Boxes: line, x, y, w, h, rot, body middle, body half height, in ten-thousandths.",\n"lines":'+
    list(shown.map(({id,text,lang,dir,author,work,year,source,english:given,english=READ[id]??given})=>({id,text,lang,...(dir==='rtl'?{dir}:{}),author,title:work,year,source,...(english?{english}:{})})))+
    ',\n"tiles":{\n'+Object.entries(tiles).map(([n,{boxes,...t}])=>`"${n}":${JSON.stringify(t).slice(0,-1)},"boxes":${list(boxes)}}`).join(',\n')+'}}\n')
  // Ask the companion's own lookup about every pixel of ink. It bends water and
  // moon with its own copy of the numbers above, so this is where a slip shows.
  const who=JSON.parse(readFileSync(join(out,'room/who.json'),'utf8')),{at:find}=(await import('../../src/breakdown/who.ts')).writers(who)
  for(const{name,w,own,items}of laid){
    let right=0,all=0
    for(let y=0;y<w;y++)for(let x=0;x<w;x++){const o=items[own[y*w+x]-1];if(o){all++;right+=find(name,(x+.5)/w,(y+.5)/w)?.id===o.id}}
    report.find(r=>r.name===name)['ink found %']=+(right/all*100).toFixed(1)
    if(right/all<.9)throw Error(`who.ts finds the right line for only ${(right/all*100).toFixed(1)}% of the ink in ${name}`)
  }
}
const want=n=>layout?town.includes(n):!only||only.includes(n)
// Sample a grey image with wrap-around, bilinear.
const sampler=(px,w,h,wrap=true)=>(x,y)=>{
  let x0=Math.floor(x),y0=Math.floor(y);const fx=x-x0,fy=y-y0
  const at=(a,b)=>{if(wrap){a=(a%w+w)%w;b=(b%h+h)%h}else if(a<0||b<0||a>=w||b>=h)return 255;return px[b*w+a]}
  return(at(x0,y0)*(1-fx)+at(x0+1,y0)*fx)*(1-fy)+(at(x0,y0+1)*(1-fx)+at(x0+1,y0+1)*fx)*fy
}

if(want('hill')){const w=2048;await save('hill',await raster(w,w,await rows(by('hill'),{w,h:w,n:34,target:.28,seed:'hill',body:.53,tall:1.5,gap:.38}),true),w,w,38)}
if(want('home')){const w=1024;await save('home',await raster(w,w,await rows(by('home','bread','school'),{w,h:w,n:19,target:.28,seed:'home',body:.53,tall:1.5,gap:.38}),true),w,w)}
if(want('tree')){const w=1024;await save('tree',await raster(w,w,await rows(by('tree'),{w,h:w,n:19,target:.28,seed:'tree',body:.53,tall:1.5,gap:.38}),true),w,w)}
if(want('roof')){
  // Short rows, each course set half a line along from the one below it, pressed hard.
  const w=1024,n=26
  await save('roof',await raster(w,w,await rows(by('roof'),{w,h:w,n,target:.6,seed:'roof',gap:.3,body:.78,tall:2,rot:.004,skew:.05,max:.085,erase:2.2,shift:i=>(i%2)*.17+(i%5)*.041}),true),w,w)
}
if(want('water')){
  const w=1024,px=await raster(w,w,await rows(by('river'),{w,h:w,n:18,target:.27,seed:'water',body:.5,tall:1.45,gap:.4}),true),at=sampler(px,w,w),o=Buffer.alloc(w*w),t=2*Math.PI/w
  const from=(x,y)=>[x+3*Math.sin(t*(3*y+x)),y+11*Math.sin(t*(2*x)+Math.sin(t*y)*1.3)+4.5*Math.sin(t*(5*x+2*y))]
  for(let y=0;y<w;y++)for(let x=0;x<w;x++)o[y*w+x]=at(...from(x,y))
  await save('water',o,w,w,46,1,from)
}
if(want('moon')){
  // Rows of writing that bow like latitudes, so the disc reads as a ball.
  const w=1024,R=498,n=20,pitch=2*R/(n+.9),r=random(hash('moon')),deal=dealer(by('moon'),r),flat=[]
  const bow=x=>Math.sqrt(1-.42*x*x),src=1400,c=src/2
  for(let i=0;i<n;i++){
    const v=-R+(i+.95)*pitch
    // Half the chord where this latitude meets the rim
    let half=0;for(let x=0;x<R;x++)if(Math.hypot(x,(Math.abs(v)+pitch*.3)*bow(x/R))<R-3)half=x
    half=Math.max(half-3,20)
    const row=[];let sum=0
    for(let k=0;k<60&&sum<half*2*.86;k++){
      // Every third row opens with Dorothy Wordsworth's crescent moon.
      const o=item(deal.peek(!k&&i%3===1&&half>330?'moon-dorothy':''),pitch,r,{body:.5,tall:1.4}),g=pitch*.4
      if(sum+o.width>half*2*1.14){if(row.length||k<45){deal.pass();continue}const q=half*2/o.width;o.size*=q;o.left*=q;o.mid*=q;o.width*=q}
      deal.keep();row.push([o,g]);sum+=o.width+g
    }
    const width=row.reduce((s,[o])=>s+o.width,0),sx=Math.max(.84,Math.min(1.16,(half*2-(sum-width-pitch*.4))/width))
    const gap=row.length>1?(half*2-width*sx)/(row.length-1):0
    let x=c-half+(row.length>1?0:(half*2-width*sx)/2)
    for(const[o]of row){o.sx=sx;o.x=x;o.y=c+v+o.mid;o.row=i;o.pen=await ink(o,pitch,.27,.05);x+=o.width*sx+gap;flat.push(o)}
  }
  note('moon',flat)
  const px=await raster(src,src,flat,false),at=sampler(px,src,src,false),o=Buffer.alloc(w*w,255)
  const from=(x,y)=>{const dx=x+.5-w/2,dy=y+.5-w/2;if(Math.hypot(dx,dy)<=R)return[c+dx,c+dy/bow(dx/R)]}
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const p=from(x,y);if(!p)continue
    o[y*w+x]=255-(255-at(...p))*Math.min(1,R-Math.hypot(x+.5-w/2,y+.5-w/2))
  }
  await save('moon',o,w,w,46,Math.PI*R*R/(w*w),from)
}
// One line to a strip, as large as the strip allows.
async function strips(list,{w,h,pad,target:even,max:most}){
  const items=[],index=[]
  for(let i=0;i<list.length;i++){
    const{line,hand,skew=0,target=even,max=most}=list[i],m=hand.m
    const lean=Math.abs(skew)*(m.top+m.bottom)
    const k=Math.min((h-pad*2)/(m.top+m.bottom),(w-pad*4)/(m.right-m.left+lean)),size=k*100
    const o={text:line.text,family:hand.family,weight:hand.weight,dir:line.dir,size,left:m.left*k,width:(m.right-m.left)*k,sx:1,skew,rot:0,pen:0,m}
    o.x=pad+Math.max(0,skew>0?m.bottom*k*skew:-m.top*k*skew);o.y=i*h+h/2+(m.top-m.bottom)/2*k
    o.pen=await ink(o,(m.top+m.bottom)*k,target,max)
    // Leave room for the pen inside the strip.
    if(o.pen){const q=1-o.pen/(h-pad*2);o.size*=q;o.left*=q;o.y=i*h+h/2+(m.top-m.bottom)/2*k*q;o.x+=o.pen/2}
    o.row=i;items.push(o);index.push({strip:i,id:line.id,hand:hand.family})
  }
  const px=await raster(w,h*list.length,items,false)
  for(let i=0;i<list.length;i++){
    let right=0,top=h,bottom=0
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px[(i*h+y)*w+x]<160){if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y}
    index[i]={...index[i],y:i*h,height:h,width:Math.min(w,right+1+pad)}
    index[i].fill=+((bottom-top+1)/h).toFixed(2)
  }
  return{px,index}
}
// The 32 rain strips: many languages, scripts and centuries, no line twice.
const RAIN=('dorothy dufu shakespeare-twelfth verlaine clark basho2 kalidasa machado saadi westron pepys tyutchev liqingzhao chaucer sowol song-he '+
  'dickinson rilke komachi ibnkhatib rosalia longfellow-summer valluvar mothergoose aurelius dannunzio bengali welsh fikret staff petofi uk').split(' ').map(n=>'rain-'+n)
if(want('rain')){
  const r=random(hash('rain')),pens=new Map(),pool=RAIN.map(id=>{const l=lines.find(l=>l.id===id);if(!l)throw Error('No rain line '+id);return l})
  const list=Array.from({length:32},(_,i)=>{
    const line=pool[i%pool.length]
    // Prefer hands whose letters are big for the height they need: a strip is thin.
    const hand=hands.get(line.id).map(h=>[(pens.get(h.family)??0)*1.2-3*(h.m.bodyTop+h.m.bodyBottom)/(h.m.top+h.m.bottom)+r()*.6,h]).sort((a,b)=>a[0]-b[0])[0][1]
    pens.set(hand.family,(pens.get(hand.family)??0)+1)
    return{line,hand,skew:UPRIGHT.has(scriptOf(line))?0:(r()-.35)*.12}
  })
  const{px,index}=await strips(list,{w:2048,h:64,pad:3,target:.27,max:.05})
  note('rain',index)
  await save('rain',px,2048,2048,46)
  writeFileSync(join(art,'rain.json'),JSON.stringify({image:'opus/writing-rain.webp',width:2048,height:2048,strip:64,strips:index},null,1)+'\n')
}
// The close-ups, each in a hand that suits its writer. Pen settings may be set per line.
const HERO=[
  ['hill-psalm','Fondamento'],['hill-leopardi','Petit Formal Script',{target:.34,max:.06}],['hill-dickinson','Dawning of a New Day'],['home-payne','Cedarville Cursive'],
  ['rain-dorothy','Homemade Apple'],['rain-clark','Meddon'],['rain-pepys','Jim Nightshade'],['rain-dufu','Yuji Syuku']]
if(want('hero')){
  const list=HERO.map(([id,family,pen])=>{
    const line=lines.find(l=>l.id===id);if(!line)throw Error('No hero line '+id)
    const hand=hands.get(id).find(h=>h.family===family);if(!hand)throw Error(`${family} can't write ${id}`)
    return{line,hand,...pen}
  })
  const{px,index}=await strips(list,{w:4096,h:128,pad:6,target:.2,max:.03})
  note('hero',index)
  await save('hero',px,4096,1024,60)
  writeFileSync(join(art,'hero.json'),JSON.stringify({image:'opus/writing-hero.webp',width:4096,height:1024,strip:128,strips:index},null,1)+'\n')
}
if(specimen!==false){
  // Every line beyond plain English letters in each hand that can write it, for checking by eye.
  const all=lines.filter(l=>specimen?l.id===specimen:/[^\x20-\x7e’]/.test(l.text)).flatMap(l=>hands.get(l.id).map(hand=>({line:l,hand})))
  for(let p=0;p*40<all.length;p++){
    const{px}=await strips(all.slice(p*40,p*40+40),{w:1400,h:48,pad:3,target:.2,max:.03})
    await sharp(px,{raw:{width:1400,height:48*Math.min(40,all.length-p*40),channels:1}}).png().toFile(join(root,`working/opus/lines/specimen-${p}.png`))
  }
}
if(layout){await browser.close();await writeLayout();console.table(report);process.exit()}
writeFileSync(join(art,'fonts.json'),JSON.stringify(FONTS.map(f=>({family:f.family,licence:f.licence,package:'@fontsource/'+f.pkg,version:f.version,
  source:`https://registry.npmjs.org/@fontsource/${f.pkg}/-/${f.pkg}-${f.version}.tgz`,page:`https://fontsource.org/fonts/${f.pkg}`})),null,1)+'\n')
await browser.close()
if(!only){
  // The credits for every line and hand that is really in the pictures.
  const ids=new Set(),names=new Set(),where=new Map(),books=new Map()
  for(const[tile,pairs]of used)for(const[id,family]of pairs){ids.add(id);names.add(family);where.set(id,(where.get(id)??new Set()).add(tile))}
  for(const l of lines)if(ids.has(l.id)){
    const link=l.source.replace(/\/cache\/epub\/(\d+)\/pg\d+\.txt$/,'/ebooks/$1').replace(/\/files\/(\d+)\/.*\.txt$/,'/ebooks/$1')
    const key=[l.author,l.work,l.year,link].join(' | ');books.set(key,[...(books.get(key)??[]),l])
  }
  const plain=(a,b)=>a[0].localeCompare(b[0],'en')
  const owner=f=>{
    const first=readFileSync(join(fontDir,f.pkg,'LICENSE'),'utf8').split('\n')[0].trim()
    if(!/^copyright/i.test(first))return OWNER[f.pkg]
    return first.replace(/\s*[\w-]+\.ttf: Copyright.*$/,'').replace(/,? with Reserved Font Names?.*$/i,'').replace(/\.? This Font Software.*$/,'').replace(/\.? Licenced under.*$/,'')
      .replace(/[|\s]*[<(]?[\w.+-]+@[\w-]+(\.[\w-]+)+[>)]?/g,m=>m.includes('|')&&m.endsWith(')')?')':'').replace(/[.,]? All rights reserved/gi,'')
      .replace(/\s+/g,' ').replace(/ ,/g,',').replace(/\.,/g,',').replace(/[,.\s]+$/,'').replace(/\([^)]*$/,'$&)')
  }
  writeFileSync(join(art,'writing-sources.txt'),[
    `LINES (${ids.size} lines from ${books.size} sources)`,'author | work | year | link | the line',
    ...[...books].sort(plain).map(([k,ls])=>`${k} | ${ls.map(l=>l.text).join(' / ')}`),'',
    `HANDS (${names.size} fonts)`,'font | copyright | licence | link',
    ...FONTS.filter(f=>names.has(f.family)).map(f=>[f.family,owner(f),{'OFL-1.1':'SIL Open Font License 1.1','Apache-2.0':'Apache License 2.0'}[f.licence],`https://fontsource.org/fonts/${f.pkg}`]).sort(plain).map(a=>a.join(' | ')),''].join('\n'))
}
console.table(report)
