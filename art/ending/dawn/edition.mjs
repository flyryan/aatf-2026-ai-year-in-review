// The first edition of the new year onto the old monitor, in one step:
//   node art/ending/dawn/edition.mjs                 January 1, 2027 from news.aatf.ai
//   node art/ending/dawn/edition.mjs --headline "…"  with other words than the edition's first topic
//   node art/ending/dawn/edition.mjs --waiting       back to the test card
//   node art/ending/dawn/edition.mjs --stand-in 2026-12-24 --force   any other day, only to look at it
// Writes src/ending/dawn/edition.json and public/ending/dawn/edition.webp, but nothing
// before everything is there. After it, in this order:
//   1. delete public/ending/dawn/town.webp, which only the test card needs
//   2. node tools/ending/says.mjs          the new headline for the screen reader
//   3. node tools/ending/shoot.mjs --only dawn --at 14 --size 1920x1080 --out working/dawn
//      and once with --size 590x1280: does the headline stand well on the glass?
//   4. npm run peek -- 2220                the small pictures over the slider, from the credits' end on
//   5. npm test, then a pull request into main as in docs/releases.md
import {existsSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const args=process.argv.slice(2),get=n=>args.includes('--'+n)?args[args.indexOf('--'+n)+1]:undefined
const list='src/ending/dawn/edition.json',cover='ending/dawn/edition.webp',day=get('stand-in')??'2027-01-01',root='https://news.aatf.ai/data/'
const write=x=>writeFileSync(list,JSON.stringify(x)+'\n')
if(args.includes('--waiting')){
  write({shows:'waiting'});rmSync('public/'+cover,{force:true});console.log('The test card is on.')
}else{
  if(get('stand-in')&&!args.includes('--force'))throw Error('A stand-in must never reach the site. To look at it: add --force, and afterwards run --waiting.')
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
const town='public/ending/dawn/town.webp',shows=JSON.parse(readFileSync(list,'utf8')).shows
if(existsSync(town)!==(shows==='waiting'))console.log(shows==='waiting'?'Missing: '+town+'. Get it back: git checkout -- '+town:'Now delete '+town+'. Only the test card needs it.')
