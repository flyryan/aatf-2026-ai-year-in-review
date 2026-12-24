import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {cards,plan,roll,sizes,turn,title,company,promise} from '../src/ending/names/cards.ts'
import {onCards,parse,parts,recordists,spoken,typefaces,writers} from '../src/ending/names/roll.ts'
import {rows} from '../src/ending/after/sources.ts'
import {all,apart,december,each,ending,long,made,minutes,pictures,seconds,span} from '../src/ending/year/numbers.ts'
import {build} from '../src/ending/year/city.ts'
import {address,days as statement,every,how,names,signs} from '../src/ending/year/signs.ts'
import {clockAt,lengthAt} from '../src/ending/year/days.ts'
import {drawn,sheet,stand} from '../src/ending/year/glyphs.ts'
import {cue,lasts as year} from '../src/ending/year/time.ts'
import {moment} from '../src/ending/world/moment.ts'
import {lasts} from '../src/ending/timing.ts'

const read=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'))
const recordings=read('src/ending/after/recordings.json'),town=read('src/ending/after/writers.json'),book=read('art/ending/year/windows.json')
const plain=html=>html.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&quot;/g,'"').replace(/&amp;/g,'&')
const shown=(c,t)=>{const {show,gone}=turn(c,t);return show*(1-gone)}

test('Both stations fill their time, and never two cards at once',()=>{
  assert.ok(Math.abs(year-lasts.year)<.001,'year/time.ts and timing.ts')
  assert.ok(Math.abs(plan.reduce((a,[,s])=>a+s,0)-lasts.names)<.01)
  for(let t=0;t<lasts.names;t+=.01)assert.ok(cards.filter(c=>shown(c,t)>.02).length<2,'two cards at '+t.toFixed(2))
})

test('Every card can be read for most of its time',()=>{
  for(const [i,c] of cards.entries()){
    let whole=0
    for(let t=0;t<lasts.names;t+=.01)if(shown(c,t)>.95)whole+=.01
    assert.ok(whole>plan[i][1]*.8,`${c.id}: ${whole.toFixed(2)} of ${plan[i][1]} s`)
  }
})

test('The credits name the maker and both AIs first, and AI News Daily last',()=>{
  assert.deepEqual(cards.slice(0,3).map(c=>c.head.name),['Ryan Duff','GPT-6.3 Astra','Claude Opus 5.6'])
  assert.ok(title&&company.name==='TrendAI')
  assert.ok(cards.at(-1).badge&&promise)
  assert.ok(roll.to<=cards.at(-1).from+.1,'the roll has gone when it comes')
})

test('Ryan’s own card is no louder than those of the two models, and still readable',()=>{
  for(const shape of ['wide','phone']){
    const own=sizes.ryan[shape],model=sizes.model[shape]
    assert.ok(own.name<=model.name,`${shape}: his name ${own.name}, theirs ${model.name}`)
    assert.ok(own.name>=own.title*2,shape+': the name leads its own card')
    assert.ok(Math.min(own.role,own.title)>=(shape==='phone'?14:17),shape+': type too small')
  }
})

// What the pictures show, as one long text each.
const onScreen=[...cards.map(c=>[c.head?.role,c.head?.name,c.head?.by,...c.lines??[],...[...c.entries??[],...c.foot?[c.foot]:[]].flatMap(e=>[e.role,e.name,e.by]),c.badge?'AI News Daily, '+address:''].filter(Boolean).join(' ').replaceAll('|',' ')),...parts.map(spoken)].join('\n')

test('Everything under Sources stands on the screen, word for word',()=>{
  const rolled=new Map(parts.map(p=>[p.role,p]))
  for(const [role,html] of rows){
    if(onCards.includes(role))continue
    const p=rolled.get(role);assert.ok(p,role+' is missing')
    assert.equal(p.runs.map(r=>r.text).join('').replace(/\.$/,''),plain(html).replace(/\.$/,''),role)
  }
  assert.equal(parts.length,rows.length-onCards.length+1)
  assert.ok(!/under Sources/i.test(onScreen),'nothing sends people to Sources')
})

test('What stands on the cards agrees with Sources',()=>{
  const roles=rows.map(([role])=>role)
  for(const role of onCards)assert.ok(roles.includes(role),role+' is no longer in Sources')
  const wanted=rows.filter(([role])=>onCards.includes(role)).map(([,html])=>plain(html)).join(' ')
  for(const name of ['Ryan Duff','GPT-6.3 Astra','OpenAI','Claude Opus 5.6','Anthropic','Nano Banana 3','Google','GPT Image 2.5','Seedance 2.5 and 2.6','ByteDance','Blender','AI News Daily','news.aatf.ai']){
    assert.ok(wanted.includes(name),name+' in Sources');assert.ok(onScreen.includes(name),name+' on the screen')
  }
  // Whoever is added to one of these rows has to be on a card too.
  const known=/Ryan Duff|GPT-6\.3 Astra|OpenAI|Claude Opus 5\.6|Anthropic|Nano Banana 3|Google|GPT Image 2\.5|Seedance 2\.5 and 2\.6|ByteDance|Blender|AI News Daily, news\.aatf\.ai/g
  const rest=wanted.replace(known,'').match(/\b[A-Z][\w.]*(?: [A-Z\d][\w.]*)*/g)??[]
  assert.deepEqual(rest.filter(w=>!/^(December.*|June.*|Film|The|From)$/.test(w)),[],'a name in Sources that no card shows')
})

test('Nobody is missing: recordists, writers, typefaces',()=>{
  const field=parts.find(p=>p.role==='Field recordings'),paper=parts.find(p=>p.lists.length===2)
  for(const [,who] of recordings)for(const one of who.split(' and '))assert.ok(field.lists[0].names.includes(one),one)
  assert.ok(spoken(field).includes(recordings.length+' recordings by '+new Set(recordings.map(r=>r[1])).size+' people'))
  for(const [who] of town.writers)assert.ok(paper.lists[0].names.includes(who),who)
  for(const [name] of town.fonts)assert.ok(paper.lists[1].names.includes(name),name)
  for(const list of [recordists,writers,typefaces])assert.equal(new Set(list).size,list.length,'nobody twice')
  for(const who of ['Wilkins','Seetharaman','Wahl','Pardo','thepok','NOAA’s Pacific Marine Environmental Laboratory','National Park Service','Biodiversity Heritage Library','Kokoro-82M','eSpeak NG','Natural Earth','three.js','Gotham','Work Sans','JetBrains Mono','Newsreader','Caveat','Anton','Barlow Condensed'])
    assert.ok(parts.some(p=>p.runs.some(r=>r.name&&r.text.includes(who))),who+' stands there as a name')
  assert.ok(onScreen.includes('CC BY 4.0')&&onScreen.includes('Modified: retuned, layered, sequenced and mixed for this film.'))
})

// tests/fonts.mjs reads the code. The names come from lists, so they are looked at here.
test('Gotham has every letter of every name, but for the two that are drawn',()=>{
  const file=readFileSync(new URL('../public/fonts/Gotham-Bold.otf',import.meta.url)),has=new Set()
  for(let i=0;i<file.readUInt16BE(4);i++)if(file.toString('latin1',12+16*i,16+16*i)==='cmap'){
    const b=file.subarray(file.readUInt32BE(20+16*i))
    for(let k=0;k<b.readUInt16BE(2);k++){
      const t=b.subarray(b.readUInt32BE(8+8*k)),n=t.readUInt16BE(6);if(t.readUInt16BE(0)!==4)continue
      for(let j=0;j<n;j+=2){const end=t.readUInt16BE(14+j),from=t.readUInt16BE(16+n+j),delta=t.readUInt16BE(16+2*n+j),jump=16+3*n+j,skip=t.readUInt16BE(jump)
        for(let v=from;v<=end&&v<65535;v++)if((skip?t.readUInt16BE(jump+skip+2*(v-from)):v+delta)%65536)has.add(v)}
    }
  }
  assert.equal(has.size,344)
  const set=[...new Set([...recordists,...writers,...typefaces,...parts.flatMap(p=>p.runs.filter(r=>r.name).map(r=>r.text))].join('')+'·')]
  assert.deepEqual(set.filter(c=>!has.has(c.codePointAt(0))).sort(),[...drawn].sort())
  for(const c of drawn)assert.ok(has.has(stand(c).codePointAt(0)),c+' is put together from a letter that is there')
  // The other two typefaces set only what every font of the film has.
  for(const p of parts)for(const c of p.role+p.runs.filter(r=>!r.name).map(r=>r.text).join('')+p.lists.map(l=>l.role).join(''))assert.ok(c.codePointAt(0)<256||'–—‘’“”'.includes(c),p.role+': '+c)
})

test('No font is ever asked for the two drawn letters',()=>{
  const asked=[],strokes=[];let now
  const c=new Proxy({},{get:(o,k)=>k==='canvas'?canvas:k==='measureText'?s=>{asked.push(s);return {width:50*[...s].length}}:k==='fillText'?s=>{asked.push(s);strokes.push([now,'type'])}
    :k==='arc'?()=>strokes.push([now,'shape']):k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}}),canvas={width:0,height:0,getContext:()=>c}
  const before=globalThis.document;globalThis.document={createElement:()=>canvas}
  try{
    const kit={renderer:{capabilities:{getMaxAnisotropy:()=>1},initTexture(){}}},styles={list:{font:'700 Gotham',size:16,ink:'#fff'}}
    for(const letter of drawn){now=letter;for(const _ of sheet(kit,styles,{list:[letter]},1,true));}
    // And in the names they come from.
    for(const name of writers.filter(n=>drawn.some(d=>n.includes(d))))for(const _ of sheet(kit,styles,{list:name},1,true));
  }finally{globalThis.document=before}
  assert.ok(asked.length>10);assert.deepEqual(asked.filter(s=>drawn.some(d=>s.includes(d))),[])
  for(const letter of drawn)assert.ok(strokes.some(([l,how])=>l===letter&&how==='shape'),letter+' is drawn')
  // The list in tests/fonts.mjs lets these two pass, and no others.
  assert.ok(readFileSync(new URL('fonts.mjs',import.meta.url),'utf8').includes("'ending/year/glyphs.ts':'"+drawn.join('')+"'"))
})

test('A new row, name and licence in Sources would come on the screen by itself',()=>{
  assert.deepEqual(parse('<a href="x">Some &amp; One</a>, <a href="y">CC0 1.0</a>.'),[{text:'Some & One',name:true},{text:', CC0 1.0',name:false}])
})

test('Eight days, 24 hours each, up to the first full cut',()=>{
  assert.deepEqual(made.lengths.map(long),['2:49','8:18','11:13','18:38','20:04','26:12','31:08','36:04'])
  assert.equal(minutes,36)
  assert.equal(statement,'Made in eight days');assert.equal(how,'from the first message to the first full cut, 36 minutes long')
  assert.equal(every,'A new edition is generated every morning.')
  const at=t=>moment(made.from.day,made.from.minutes+clockAt(t).minutes)
  assert.equal(at(cue.days[0]-1),'December 16, 1:57 PM')
  cue.days.forEach((t,i)=>assert.equal(at(t),'December '+(16+i)+', 1:57 PM'))
  assert.equal(at(cue.made),'December 24, 6:36 AM');assert.ok(span<8*1440)
  cue.days.forEach((t,i)=>assert.equal(long(lengthAt(i,t+cue.day)),long(made.lengths[i])))
  for(const phone of [true,false])for(const name of names){
    const words=signs(phone)[name].rows.map(r=>r.runs.map(x=>x.text).join('')).join(' ').trim()
    assert.equal(words,name==='made'?statement+' '+how:'Every story in this film comes from AI News Daily. '+address+' '+every)
  }
})

test('The city is built from the first full cut, however long the film is today',()=>{
  assert.equal(made.film,1868);assert.equal(book.seconds,made.film);assert.equal(seconds,made.film)
  assert.equal(all,made.lengths.at(-1));assert.equal(ending,296);assert.equal(pictures,Math.ceil(296/apart))
  assert.equal(Buffer.from(book.means,'base64').length,3*(seconds+pictures+book.days.length))
  assert.ok(!/peek/.test(readFileSync(new URL('../art/ending/year/windows.mjs',import.meta.url),'utf8')))
  // Every second has one window, and flies to the tower of its own day.
  const city=build(),seen=new Set()
  for(let i=0;i<city.count;i++){
    const s=city.ids[4*i],day=city.slot[4*i];seen.add(s)
    assert.ok(s<made.lengths[day]&&(!day||s>=made.lengths[day-1]),'second '+s+' on day '+(day+1))
    assert.equal(city.slot[4*i+1],Math.floor(s/each))
    assert.ok(city.when[4*i+1]+cue.flies<=cue.made+.05,'second '+s+' comes too late')
  }
  assert.equal(seen.size,all)
})

test('The covers are counted once, where the score reads them too',()=>{
  const packed=book.days,there=readdirSync(new URL('../public/days/',import.meta.url)).filter(f=>/^2026-.*\.webp$/.test(f)).map(f=>f.slice(5,10)).sort()
  assert.equal(december,packed.filter(d=>d.startsWith('12')).length)
  assert.ok(december>=21&&december<=31&&packed.length<=375)
  for(const d of packed)assert.ok(there.includes(d),d)
  assert.ok(Math.abs(cue.lastStep*(december-1)-2.6)<1e-9,'they go out at the address within the same time')
})
