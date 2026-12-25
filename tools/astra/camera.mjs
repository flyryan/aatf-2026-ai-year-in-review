import {chromium} from 'playwright'
import {createServer} from 'vite'
import {pathToFileURL} from 'node:url'

// Render the same browser scene that receives the music in the player.
// Local Vite is bound only to loopback. Pass an offline proof for QA.
export async function withCamera(draw,offline,loop=false){
  let browser,server
  const errors=[]
  try{
    let url
    if(offline)url=pathToFileURL(offline).href
    else{
      // Avoid scanning unrelated review exports and unexpanded guide templates.
      server=await createServer({
        server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},
        optimizeDeps:{entries:['astra.html']},logLevel:'error'
      })
      await server.listen()
      url=server.resolvedUrls.local[0]+'astra.html'
    }
    const args=['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']
    if(process.platform==='darwin')args.push('--enable-features=Metal')
    browser=await chromium.launch({channel:process.env.ASTRA_BROWSER||'chrome',args})
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,820))})
    page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url().slice(0,78))})
    await page.goto(url+'?capture'+(loop?'&loop':''),{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.capture!==undefined||document.body.innerText.includes('Reload film'))
    await page.evaluate(()=>document.fonts.ready)
    const check=()=>{if(errors.length)throw new Error(errors.splice(0,4).join('\n'))}
    check()
    await draw(page,check)
    check()
  }finally{
    await browser?.close()
    await server?.close()
  }
}
