// AI News Daily as a browser shows it: a picture of the page for the old monitor on Skunky's desk.
import {chromium} from 'playwright'
// The window is as wide as the glass and tall enough to fill it (pageBox in src/ending/dawn/screen.ts).
export const size=[820,Math.round(820*210/240)]
export async function photograph(day){
  const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  try{
    const page=await browser.newPage({viewport:{width:size[0],height:size[1]},deviceScaleFactor:2,colorScheme:'light',locale:'en-US',timezoneId:'America/New_York',reducedMotion:'reduce'})
    await page.goto('https://news.aatf.ai/?date='+day,{waitUntil:'networkidle',timeout:60000})
    await page.locator('.hero-image').waitFor()
    // The banner for this film isn't part of the day's page: the monitor would show the film in the film.
    await page.evaluate(()=>{const b=document.querySelector('.yir.banner');(b?.parentElement?.children.length===1?b.parentElement:b)?.remove()})
    await page.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode().catch(()=>{}))]));await page.waitForTimeout(800)
    return await page.screenshot({type:'png'})
  }finally{await browser.close()}
}
