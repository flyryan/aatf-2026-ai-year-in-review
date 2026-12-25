// How long the roll of credits is, how fast it runs, and how long a line of it
// can be read, for some shapes of the picture:
//   node --experimental-strip-types art/ending/year/roll.mjs
import {createServer} from 'vite'
import {chromium} from 'playwright'
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['ending.html','src/ending/year/look.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
  const page=await browser.newPage()
  await page.goto(server.resolvedUrls.local[0]+'src/ending/year/look.html?id=names&w=64&h=36')
  for(const [w,h] of [[1280,720],[1024,768],[1680,720],[960,1280],[390,844],[390,664]]){
    const r=await page.evaluate(async([w,h])=>{
      await Promise.all(['700 20px Gotham','500 20px Work','500 20px Jet'].map(f=>document.fonts.load(f)))
      const {course,place}=await import('/src/ending/names/roll.ts'),{edges,unit}=await import('/src/ending/names/cards.ts')
      const all=place(w<h);let n;do n=all.next();while(!n.done)
      // It starts under the card of the tools, which ends at about two thirds of the picture.
      const {way,speed}=course(.66*h,n.value.high,unit(w,h),h)
      return {high:n.value.high,glyphs:n.value.rows.reduce((a,r)=>a+r.text.length,0),u:unit(w,h),edge:edges(w<h),way,speed}
    },[w,h])
    const {way,speed}=r,seen=(r.edge[2]-r.edge[1])*h/speed
    console.log(`${w}x${h}: ${Math.round(r.high)} units, ${r.glyphs} letters, ${Math.round(speed/r.u)} units a second, a line is whole for ${seen.toFixed(1)} s, ${(way/h).toFixed(2)} pictures in all`)
  }
}finally{await browser.close();await server.close()}
