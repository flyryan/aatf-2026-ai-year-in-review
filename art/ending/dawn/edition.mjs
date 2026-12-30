// The front pages of AI News Daily on the old monitor: in the morning January 1, 2027, and the
// evening before, when he presses a key, December 31, 2026. Each in one step:
//   node art/ending/dawn/edition.mjs                 January 1, 2027 from news.aatf.ai
//   node art/ending/dawn/edition.mjs --eve           December 31, 2026, for the evening
//   … --headline "…"                                 with other words than the edition's first topic
//   … --stand-in 2026-12-24 --force                  any other day, only to look at it
//   node art/ending/dawn/edition.mjs --waiting       the morning back to the test card
// Writes src/ending/dawn/edition.json and public/ending/dawn/edition.webp, with --eve
// src/ending/landing/eve.json and public/ending/landing/eve.webp, but nothing before everything
// is there. A stand-in keeps its own date. In the evening npm test lets December 30 stand until
// December 31 is out, and nothing older.
// What comes after it is in docs/releases.md: "December 31" and "January 1".
import {existsSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const args=process.argv.slice(2),get=n=>args.includes('--'+n)?args[args.indexOf('--'+n)+1]:undefined
const eve=args.includes('--eve'),list=eve?'src/ending/landing/eve.json':'src/ending/dawn/edition.json',cover=eve?'ending/landing/eve.webp':'ending/dawn/edition.webp',day=get('stand-in')??(eve?'2026-12-31':'2027-01-01'),root='https://news.aatf.ai/data/'
const write=x=>writeFileSync(list,JSON.stringify(x)+'\n')
if(args.includes('--waiting')){
  if(eve)throw Error('Only the morning can wait: the evening has no test card.')
  write({shows:'waiting'});rmSync('public/'+cover,{force:true});console.log('The test card is on.')
}else{
  if(get('stand-in')&&!args.includes('--force'))throw Error('A stand-in must never reach the site. To look at it: add --force, and afterwards run '+(eve?'--eve for the real day.':'--waiting.'))
  const load=async name=>{
    const r=await fetch(root+day+'/'+name,{signal:AbortSignal.timeout(30000)})
    if(!r.ok)throw Error(day+'/'+name+': '+r.status+'. Is this edition out yet? Look at https://news.aatf.ai/?date='+day)
    return Buffer.from(await r.arrayBuffer())
  }
  const summary=JSON.parse(await load('summary.json')),picture=await load('hero.webp')
  if(summary.date!==day)throw Error('That is the edition of '+summary.date+', not of '+day)
  const headline=(get('headline')??summary.top_topics?.[0]?.name??'').trim()
  if(!headline)throw Error('This edition has no first topic. Give the words with --headline "…".')
  const date=new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(day+'T00:00:00Z'))
  // As large as the glass can show it.
  const small=await sharp(picture).resize({width:960,withoutEnlargement:true}).webp({quality:84}).toBuffer()
  writeFileSync('public/'+cover,small);write({shows:'edition',date,headline,cover})
  console.log(date+': "'+headline+'", cover '+Math.round(small.length/1024)+' KB')
  console.log('The other topics of the day: '+summary.top_topics.slice(1).map(t=>t.name).join(' · '))
}
if(!eve){
  const town='public/ending/dawn/town.webp',shows=JSON.parse(readFileSync(list,'utf8')).shows
  if(existsSync(town)!==(shows==='waiting'))console.log(shows==='waiting'?'Missing: '+town+'. Get it back: git checkout -- '+town:'Now delete '+town+'. Only the test card needs it.')
}
