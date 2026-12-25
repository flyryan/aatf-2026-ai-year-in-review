// Every thirtieth of a second of the ending, each compared with the one before:
//   node tools/ending/pops.mjs [41:53|snow] --size 960x540 --out working/ending/build/LANE/pops
// Finds what the eye takes for a fault: a picture that jumps, one that flashes
// and is gone, one that stands still in the middle of a movement, and a movement
// in jerks. Much of it is meant: cuts, bursts, pixels, drawings on twos. Seconds on
// the clock of the whole ending, and all of it if none are given. The name of a station
// stands for its seconds with both handovers. The found places come as a sheet of threes.
// --at 35.2,37.47 instead shows those places and nothing else.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import sharp from 'sharp'
import {mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {part,place} from './place.mjs'
const args=process.argv.slice(2),get=(n,d)=>args.includes('--'+n)?args[args.indexOf('--'+n)+1]:d
const [from,to]=part(args[0]),[w,h]=get('size','960x540').split('x').map(Number),out=get('out','working/ending/build/pops'),rate=Number(get('rate',30))
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const flags=['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader'];if(process.platform==='darwin')flags.push('--enable-features=Metal')
const browser=await chromium.launch({channel:'chrome',args:flags})
try{
  const page=await browser.newPage({viewport:{width:Math.min(w,1600),height:Math.min(h,1400)}})
  page.on('pageerror',e=>console.log('[error]',e.message))
  await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&size='+w+'x'+h)
  await page.waitForFunction(()=>window.capture,null,{timeout:300000})
  // Small pictures: 32 by 18 fields of 5 by 5 points, whichever way it is held.
  const wide=w>h,W=wide?160:90,H=wide?90:160,asked=get('at'),n=asked?0:Math.floor((to-from)*rate),rows=[]
  const small=(t)=>page.evaluate(async({from,n,rate,w,h,W,H})=>{
    const c=window.small??=Object.assign(document.createElement('canvas'),{width:W,height:H}),g=c.getContext('2d',{willReadFrequently:true})
    g.imageSmoothingQuality='high';const rows=[]
    const read=async t=>{await window.capture(t,w,h,false);g.drawImage(window.shown(),0,0,W,H);return g.getImageData(0,0,W,H).data}
    const field=(a,b)=>{
      let top=0,all=0
      for(let y=0;y<H;y+=5)for(let x=0;x<W;x+=5){
        let s=0
        for(let j=0;j<5;j++)for(let i=0;i<5;i++){const k=((y+j)*W+x+i)*4;s+=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])}
        s/=75;all+=s;if(s>top)top=s
      }
      return [top,all/(W*H/25)]
    }
    let [a,b]=window.last??[]
    for(let i=0;i<n;i++){const c=await read(from+i/rate);rows.push([from+i/rate,...(b?field(b,c):[0,0]),...(a?field(a,c):[0,0])]);a=b;b=c}
    window.last=[a,b]
    return rows
  },t)
  const began=Date.now()
  for(let i=0;i<n;i+=90)rows.push(...await small({from:from+i/rate,n:Math.min(90,n-i),rate,w,h,W,H}))
  if(!asked)console.log(rows.length+' pictures, '+((Date.now()-began)/rows.length).toFixed(0)+' ms each')
  rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true});writeFileSync(out+'/rows.json',JSON.stringify(rows.map(r=>r.map(x=>+x.toFixed(3)))))
  const middle=a=>[...a].sort((x,y)=>x-y)[a.length>>1],found=[]
  for(let i=3;i<rows.length-3;i++){
    const near=k=>middle([-6,-5,-4,-3,-2,2,3,4,5,6].map(d=>rows[i+d]?.[k]).filter(x=>x!==undefined))
    const [t,top,all]=rows[i],a=near(1),b=near(2)
    // Gone again in the next one: that one is close to the one before.
    const flash=top>8&&rows[i+1][1]>8&&rows[i+1][3]<.45*Math.min(top,rows[i+1][1])&&top>2.5*a
    const jump=!flash&&(top>10&&top>5*(a+.6)||all>2.5&&all>4*(b+.25))
    const still=all<.12*b&&b>.35&&all<.05
    if(flash||jump||still)found.push({t,i,kind:flash?'flash':jump?'jump':'still',top,all,a,b})
  }
  // A movement that goes in jerks: from one picture to the next now much, now
  // little. Half a second at a time.
  for(let i=1;i+rate/2<rows.length-1&&!asked;i+=rate/2){
    const some=rows.slice(i,i+rate/2),d=middle(some.map(r=>r[2])),shake=middle(some.map((r,k)=>Math.abs(r[2]-(rows[i+k-1][2]+rows[i+k+1][2])/2)))
    if(d>.8&&shake>.3*d)console.log('jerks '+some[0][0].toFixed(2).padStart(7),'('+place(some[0][0])+')','from picture to picture',d.toFixed(2),'shaking by',shake.toFixed(2))
  }
  if(asked)found.push(...asked.split(',').map(t=>({t:Number(t),kind:''})))
  else for(const f of found)console.log(f.kind.padEnd(6),f.t.toFixed(2).padStart(7),'('+place(f.t)+')','field',f.top.toFixed(1),'usual',f.a.toFixed(1),' whole',f.all.toFixed(2),'usual',f.b.toFixed(2))
  const tiles=[],cw=wide?420:200,ch=Math.round(cw*h/w)
  for(const f of found.slice(0,24))for(const d of [-1,0,1]){
    const data=await page.evaluate(async({t,w,h})=>{await window.capture(t,w,h,false);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(window.shown(),0,0,w,h);return c.toDataURL('image/jpeg',.9)},{t:f.t+d/rate,w,h})
    tiles.push(await sharp(await sharp(Buffer.from(data.split(',')[1],'base64')).resize(cw,ch).toBuffer()).composite([{input:Buffer.from(`<svg width="${cw}" height="${ch}"><text x="6" y="18" font-family="monospace" font-size="15" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${(f.t+d/rate).toFixed(2)}${d?'':' '+f.kind}</text></svg>`)}]).toBuffer())
  }
  const across=wide?3:9
  if(tiles.length)await sharp({create:{width:across*(cw+4),height:Math.ceil(tiles.length/across)*(ch+4),channels:3,background:'#222'}}).composite(tiles.map((input,i)=>({input,left:i%across*(cw+4),top:Math.floor(i/across)*(ch+4)}))).jpeg({quality:86}).toFile(out+'/sheet.jpg')
}finally{await browser.close();await server.close()}
