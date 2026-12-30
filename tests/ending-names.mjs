import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {above,cards,edges,makers,markAt,modelAt,paintCard,plan,roll,sizes,sourceAt,turn,title,company,promise,unit} from '../src/ending/names/cards.ts'
import {closing,course,onCards,parse,parts,place,said,stops} from '../src/ending/names/roll.ts'
import {credits,field,rows,writers} from '../src/ending/after/sources.ts'
import {all,apart,days as towers,december,each,ending,long,made,minutes,pictures,released,seconds,span,today} from '../src/ending/year/numbers.ts'
import {build} from '../src/ending/year/city.ts'
import {address,cut,days as statement,every,how,names,signs,times} from '../src/ending/year/signs.ts'
import {clockAt,counted,later,lengthAt,raised,whole} from '../src/ending/year/days.ts'
import {cells,fresh,noted,size} from '../src/ending/year/later.ts'
import {cue,lasts as year} from '../src/ending/year/time.ts'
import {moment} from '../src/ending/world/moment.ts'
import {lasts,length} from '../src/ending/timing.ts'
import {lead,releasePage} from '../tools/previously-film.mjs'
import {parts as chapters} from '../src/december/parts.ts'
import sharp from 'sharp'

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

test('Ryan’s own card is quieter than those of the two models, and still readable',()=>{
  for(const shape of ['wide','phone']){
    const own=sizes.ryan[shape],model=sizes.model[shape]
    assert.ok(own.name<=model.name*.6,`${shape}: the name ${own.name}, theirs ${model.name}`)
    assert.ok(own.name>=own.title*1.5,shape+': the name leads its own card')
    assert.ok(Math.min(own.role,own.title)>=(shape==='phone'?14:17),shape+': type too small')
  }
})

// What the pictures show, as one long text each.
const onScreen=[...cards.map(c=>[c.head?.role,c.head?.name,c.head?.by,...c.lines??[],...[...c.entries??[],...c.foot?[c.foot]:[]].flatMap(e=>[e.role,e.name,e.by]),c.badge?'AI News Daily, '+address:''].filter(Boolean).join(' ').replaceAll('|',' ')),...said].join('\n')

test('Every row of Sources has its credit on the screen',()=>{
  const rolled=new Map(parts.map(p=>[p.role,p])),short=[]
  for(const [role,html,less] of [...rows,field]){
    if(onCards.includes(role))continue
    const p=rolled.get(role);assert.ok(p,role+' is missing')
    assert.equal(p.runs.map(r=>r.text).join('').replace(/\.$/,''),plain(less??html).replace(/\.$/,''),role)
    if(less)short.push(role)
  }
  // All others stand there word for word, above all the voices, whose licence asks for it.
  assert.deepEqual(short,['Typefaces','Drawn with'])
  assert.equal(parts.length,rows.length-onCards.length+1)
  assert.equal(parts.findIndex(p=>p.role===field[0]),parts.findIndex(p=>p.role==='Humpback whales')+1)
})

test('The last line of the roll says where all the names are, and is no row of Sources',()=>{
  assert.equal(closing,'Every recording, work and typeface is named under Sources.')
  assert.ok(!plain(credits).includes(closing)&&!parts.some(p=>p.runs.some(r=>/Sources/.test(r.text))))
  for(const phone of [false,true]){
    const {rows}=drawnOn(()=>{},place(phone)),first=rows.findLastIndex(r=>r.text==='Every'),line=rows.slice(first),before=rows.slice(0,first)
    assert.equal(line.map(r=>r.text).join(' '),closing);assert.ok(line.every(r=>r.style==='text'),'quiet')
    assert.equal(before.findLast(r=>r.style==='role').text,'Drawn with')
    // Its distance is that of a new credit, and it has no heading.
    const baseline=[...new Set(before.map(r=>r.y))],[a,b]=[before.findLast(r=>r.style==='role').y,baseline.filter(y=>y<before.findLast(r=>r.style==='role').y).at(-1)]
    assert.ok(Math.abs(line[0].y-baseline.at(-1)-(a-b))<.01)
  }
  const words=read('src/ending/says.json').names;assert.equal(words.at(-2)[1],closing);assert.ok(words.at(-2)[0]<roll.to-2)
})

test('A short form leaves out the notice, and no name',()=>{
  for(const [role,html,less] of rows)if(less){
    const names=s=>[...s.matchAll(/<a [^>]*>(.*?)<\/a>/g)].map(m=>m[0]).filter(a=>!a.includes('openfontlicense'))
    assert.deepEqual(names(less),names(html),role)
  }
  // Under Sources stands the notice of the very version that the film ships.
  const drawn=plain(rows.find(([role])=>role==='Drawn with')[1]),notice=readFileSync(new URL('../node_modules/three/LICENSE',import.meta.url),'utf8').match(/Copyright © [\d-]+ three\.js authors/)[0].replace('-','–')
  assert.ok(drawn.includes(notice),drawn)
  assert.ok(!/©|Copyright|Open Font/.test(onScreen))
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

test('Nobody is missing: recordists, writers, typefaces',async()=>{
  const items=html=>[...html.matchAll(/<li>(.*?)<\/li>/gs)].map(m=>plain(m[1]).replaceAll('&#39;',"'"))
  const listed=items(credits)
  for(const [title,who] of recordings)assert.ok(listed.includes(title+' by '+who),title+' by '+who)
  assert.equal(listed.length,recordings.length)
  assert.ok(plain(field[1]).startsWith(recordings.length+' recordings by '+new Set(recordings.map(r=>r[1])).size+' people'))
  const works=new Set(town.writers.map(([who,work])=>who+'|'+work))
  assert.equal(plain(rows.find(([role])=>role==='Handwriting in the paper town')[1]),`Quotations from ${works.size} works, in ${town.fonts.length} handwriting typefaces.`)
  // The ending's own page opens the list there, the film's has all of them at the story.
  let shown='',open
  const before=globalThis.document,line={insertAdjacentHTML:(_,html)=>{shown+=html},after(){}},more={open:true,dataset:{},addEventListener:(_,go)=>{open=go},insertAdjacentHTML:(_,html)=>{shown+=html}}
  globalThis.document={getElementById:()=>null,createElement:()=>more}
  // The page's own import of the list says nothing of its kind. Vite needs no word for it, Node does.
  const hooks=registerHooks({load:(url,context,next)=>next(url,url.endsWith('writers.json')?{...context,importAttributes:{type:'json'}}:context)})
  try{writers({querySelector:()=>line});await open()
    const own=items(shown);assert.equal(own.length,town.writers.length+town.fonts.length)
    for(const [who,work] of town.writers)assert.ok(own.some(i=>i.startsWith(who+', '+work+', ')),who+', '+work)
    for(const [name] of town.fonts)assert.ok(own.some(i=>i.startsWith(name+'. ')),name)
    shown='';globalThis.document={getElementById:()=>({})};writers({querySelector:()=>line});assert.ok(shown.includes('href="#story-opus"'))
  }finally{globalThis.document=before;hooks.deregister()}
  const written=readFileSync(new URL('../december.html',import.meta.url),'utf8')
  for(const [file,page] of [['december.html',written],['the released page',releasePage(written)]]){
    const from=page.indexOf('id="story-opus"'),story=page.slice(from,page.indexOf('</section>',from)),there=items(story)
    for(const [who,work] of town.writers)assert.ok(there.some(i=>i.includes(who)&&i.includes(work)),file+': '+who+', '+work)
    for(const [name,,,url] of town.fonts)assert.ok(story.includes(`href="${url}">${name}</a>`),file+': '+name)
  }
  for(const who of ['Wilkins','Seetharaman','Wahl','Pardo','thepok','NOAA’s Pacific Marine Environmental Laboratory','National Park Service','Freesound','BigSoundBank','Biodiversity Heritage Library','Kokoro-82M','eSpeak NG','Natural Earth','three.js','Gotham','Hoefler&Co.','Work Sans','JetBrains Mono','Newsreader','Caveat','Anton','Barlow Condensed'])
    assert.ok(parts.some(p=>p.runs.some(r=>r.name&&r.text.includes(who))),who+' stands there as a name')
  assert.ok(onScreen.includes('CC BY 4.0')&&onScreen.includes('Modified: retuned, layered, sequenced and mixed for this film.'))
})

// tests/fonts.mjs reads the code. The names come from a list, so they are looked at here.
test('Gotham has every letter of every name',()=>{
  const file=readFileSync(new URL('../public/fonts/Gotham-Bold.otf',import.meta.url)),has=new Set()
  for(let i=0;i<file.readUInt16BE(4);i++)if(file.toString('latin1',12+16*i,16+16*i)==='cmap'){
    const b=file.subarray(file.readUInt32BE(20+16*i))
    for(let k=0;k<b.readUInt16BE(2);k++){
      const t=b.subarray(b.readUInt32BE(8+8*k)),n=t.readUInt16BE(6);if(t.readUInt16BE(0)!==4)continue
      for(let j=0;j<n;j+=2){const end=t.readUInt16BE(14+j),from=t.readUInt16BE(16+n+j),delta=t.readUInt16BE(16+2*n+j),jump=16+3*n+j,skip=t.readUInt16BE(jump)
        for(let v=from;v<=end&&v<65535;v++)if((skip?t.readUInt16BE(jump+skip+2*(v-from)):v+delta)%65536)has.add(v)}
    }
  }
  assert.ok([344,357].includes(has.size),'neither Gotham nor the stand-in')
  const set=[...new Set(parts.flatMap(p=>p.runs.filter(r=>r.name).map(r=>r.text)).join(''))]
  assert.deepEqual(set.filter(c=>!has.has(c.codePointAt(0))),[])
  // The other two typefaces set only what every font of the film has.
  for(const p of parts)for(const c of p.role+p.runs.filter(r=>!r.name).map(r=>r.text).join(''))assert.ok(c.codePointAt(0)<256||'–—‘’“”'.includes(c),p.role+': '+c)
})

// Paints without a browser and writes down where. Gotham's own widths, the one
// width of Jet, and Work a little wider than it is.
const metrics=name=>{
  const file=readFileSync(new URL('../public/fonts/Gotham-'+name+'.otf',import.meta.url)),table={},wide=new Map()
  for(let i=0;i<file.readUInt16BE(4);i++)table[file.toString('latin1',12+16*i,16+16*i)]=file.subarray(file.readUInt32BE(20+16*i))
  const em=table.head.readUInt16BE(18),many=table.hhea.readUInt16BE(34),b=table.cmap
  for(let k=0;k<b.readUInt16BE(2);k++){
    const t=b.subarray(b.readUInt32BE(8+8*k)),n=t.readUInt16BE(6);if(t.readUInt16BE(0)!==4)continue
    for(let j=0;j<n;j+=2){const end=t.readUInt16BE(14+j),from=t.readUInt16BE(16+n+j),delta=t.readUInt16BE(16+2*n+j),jump=16+3*n+j,skip=t.readUInt16BE(jump)
      for(let v=from;v<=end&&v<65535;v++){const g=skip?t.readUInt16BE(jump+skip+2*(v-from)):v+delta&65535;if(g)wide.set(v,table.hmtx.readUInt16BE(4*Math.min(g,many-1))/em)}}
  }
  return wide
}
const black=metrics('Black'),bold=metrics('Bold')
const paper=(put=()=>{})=>({createElement:()=>{
  const canvas={width:0,height:0},wide=s=>{
    const [,px,family]=/([\d.]+)px (\w+)/.exec(c.font),each=family==='Gotham'?v=>(c.font.startsWith('900')?black:bold).get(v)??.6:family==='Jet'?()=>.6:v=>v===32?.3:.57
    return [...s].reduce((n,l)=>n+each(l.codePointAt(0))*px+parseFloat(c.letterSpacing??0),0)
  }
  const c={canvas,font:'10px Work',measureText:s=>({width:wide(s)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),drawImage(){},
    fillText(s,x,y){const px=+/([\d.]+)px/.exec(c.font)[1],w=wide(s),left=x-(c.textAlign==='center'?w/2:c.textAlign==='right'?w:0);put({s,px,left,right:left+w,top:y-.74*px,foot:y+.22*px,canvas})}}
  canvas.getContext=()=>c;return canvas
}})
const drawnOn=(put,work)=>{const before=globalThis.document;globalThis.document=paper(put);try{let n=work.next();while(!n.done)n=work.next();return n.value}finally{globalThis.document=before}}
const shapes=[[1280,720],[1366,768],[1920,1080],[1920,1010],[1920,950],[1920,880],[844,390],[932,430],[568,320],[1680,720],[1728,720],[2560,1080],[1024,768],[1194,834],[1080,1080],[960,1280],[1080,1920],[390,844],[390,664],[320,568]]

test('In every shape all lines of every card are there, and clear of the hill of covers',()=>{
  const image={width:4,height:4}
  for(const [w,h] of shapes){
    const top=above(w<h)*h,sizesHere=[]
    for(const card of cards){
      const lines=[],p=drawnOn(l=>lines.push(l),paintCard(card,w,h,{badge:image,logo:image,makers:{OpenAI:image,Anthropic:image}},true)),here=`${card.id} at ${w}x${h}: `
      assert.ok(lines.length,here+'nothing painted')
      for(const {s,left,right,top:a,foot,canvas} of lines)assert.ok(left>=w*.02&&right<=w*.98&&a>=0&&foot<=canvas.height&&foot+top<=h*.665,here+`“${s}” from ${Math.round(a)} to ${Math.round(foot)} of ${canvas.height}, ${Math.round(left)} to ${Math.round(right)} of ${w}`)
      if(p.logo)assert.ok(p.logo.top+p.logo.canvas.height+top<h*.665,here+'the mark')
      if(card.lines){sizesHere.push(lines[0].px,lines[0].top);assert.ok(lines.map(l=>l.s).join(' ').endsWith(card.lines.at(-1).replace('|',' ')),here+'its last line')}
    }
    assert.ok(Math.abs(sizesHere[0]-sizesHere[2])<.01&&Math.abs(sizesHere[1]-sizesHere[3])<.01,'both models are set alike at '+w+'x'+h)
  }
  // At 16:9 and in a narrower picture nothing about them has changed.
  for(const [w,h] of [[1280,720],[1024,768]])assert.ok(Math.abs(modelAt(w,h,5,2).top-(Math.round(h*.6)*.16+64*w/1280))<.5&&Math.abs(modelAt(w,h,5,2).big-80*w/1280)<.01)
  assert.ok(modelAt(1728,720,5,2).line/720>25/640*.93,'never much smaller')
})

test('The wordmarks are the makers’ own files, as makers says they are',()=>{
  for(const [by,{file,size,caps}] of Object.entries(makers)){
    const svg=readFileSync(new URL('../public/'+file,import.meta.url),'utf8')
    // Shapes in the one light colour the maker gives them, and nothing else.
    assert.deepEqual([...svg.matchAll(/<(\w+)/g)].map(m=>m[1]).filter(n=>n!=='svg'&&n!=='path'),[],by)
    assert.deepEqual([...new Set([...svg.matchAll(/fill="([^"]+)"/g)].map(m=>m[1].toLowerCase()).filter(c=>c!=='none'))],[{OpenAI:'#fff',Anthropic:'#faf9f5'}[by]],by+': the maker’s colour')
    assert.ok(svg.length<2200,by+': as small as it was')
    const root=/<svg[^>]*>/.exec(svg)[0],box=/viewBox="([^"]+)"/.exec(root)?.[1].trim().split(/[\s,]+/).map(Number).slice(2)??['width','height'].map(n=>parseFloat(new RegExp(' '+n+'="([^"]+)').exec(root)[1]))
    assert.ok(Math.abs(box[0]/box[1]-size[0]/size[1])<.001,by+': the proportions of its file')
    assert.ok(caps[0]>=0&&caps[1]<=1&&caps[1]>caps[0])
  }
})

test('Both models carry their maker’s own wordmark, whole and with air around it, in every shape',()=>{
  const image={width:4,height:4},models=cards.filter(c=>c.lines)
  assert.deepEqual(models.map(c=>c.head.by),Object.keys(makers))
  for(const [w,h] of shapes){
    const seen=models.map(card=>{
      const lines=[],by=card.head.by,mark=makers[by],p=drawnOn(l=>lines.push(l),paintCard(card,w,h,{badge:image,logo:image,makers:{OpenAI:image,Anthropic:image}},true)),here=`${by} at ${w}x${h}: `
      assert.ok(!lines.some(l=>l.s===by),here+'no type in its place')
      const rows=modelAt(w,h,5,2),name=lines[0],k=name.px/rows.big,y=name.foot-.22*name.px,at=markAt(mark,w/2,y,name.px,rows.by*k),[top,foot]=mark.caps.map(c=>at.top+c*at.high)
      assert.ok(Math.abs(at.wide/at.high-mark.size[0]/mark.size[1])<1e-9,here+'its proportions')
      assert.ok(p.logo.left<=at.left&&p.logo.top<=at.top&&p.logo.left+p.logo.canvas.width>=at.left+at.wide&&p.logo.top+p.logo.canvas.height>=at.top+at.high,here+'the whole file')
      // The file's own air stays free: nothing but the name above, the first line below.
      assert.ok(at.top>=y-.01*name.px,here+'free of the name');assert.ok(top>=y+.2*name.px+.5*(foot-top),here+'free of the tail of a p');assert.ok(at.top+at.high<=lines[1].top,here+'free of the first line')
      assert.ok(at.left>=0&&at.left+at.wide<=w,here+'inside the picture')
      return [top,foot]
    })
    for(const i of [0,1])assert.ok(Math.abs(seen[0][i]-seen[1][i])<.01,`one height and one base at ${w}x${h}`)
  }
})

test('The name of a licence never breaks, on any shape',()=>{
  const wanted=parts.flatMap(p=>p.runs.map(r=>r.text).join('').match(/(?:[A-Z]\w* )+License(?: \d[\d.]*\d)?|CC0 1\.0|CC BY 4\.0/g)??[])
  assert.ok(wanted.includes('Apache License 2.0')&&wanted.includes('CC BY 4.0')&&wanted.includes('MIT License'))
  for(const phone of [false,true]){
    const lines=new Map()
    for(const r of drawnOn(()=>{},place(phone)).rows){if(!lines.has(r.y))lines.set(r.y,[]);lines.get(r.y).push(r)}
    const all=[...lines.values()].map(l=>l.sort((a,b)=>a.x-b.x).map(r=>r.text).join(' '))
    for(const name of new Set(wanted))assert.equal(all.reduce((n,l)=>n+l.split(name).length-1,0),wanted.filter(w=>w===name).length,(phone?'phone: ':'wide: ')+name)
  }
})

test('The last line is still there when AI News Daily takes over',()=>{
  const card=cards.at(-1)
  assert.ok(card.to-card.from>6,'it has its time')
  assert.ok(roll.rest>.2&&roll.rest<.4)
})

test('Without motion every credit of the roll is whole on one of its pages, in every shape',()=>{
  const image={width:4,height:4},tools=cards.find(c=>c.id==='tools')
  assert.ok(stops.every(([from,shows],i)=>from>=roll.from&&from<roll.to&&shows>roll.from+1.8&&shows<roll.to-.5&&(!i||shows>stops[i-1][1])))
  for(const [w,h] of shapes){
    const phone=w<h,u=unit(w,h),[,top,foot]=edges(phone),lines=[]
    drawnOn(l=>lines.push(l),paintCard(tools,w,h,{badge:image,logo:image,makers:{OpenAI:image,Anthropic:image}},true))
    const below=above(phone)*h+Math.max(...lines.map(l=>l.foot))+(10+(phone?26:44))*u,{rows,high}=drawnOn(()=>{},place(phone)),{up}=course(below,high,u,h)
    const blocks=[];for(const r of rows)if(r.style==='role')blocks.push([r]);else blocks.at(-1).push(r)
    assert.equal(blocks.length,parts.length)
    for(const b of blocks){
      const first=below+b[0].y*u-.75*(phone?14:17.5)*u,end=below+Math.max(...b.map(r=>r.y))*u+.22*(phone?16:23)*u
      assert.ok(stops.some(([,t])=>first-up(t)>=top*h&&end-up(t)<=foot*h),`${b[0].text} at ${w}x${h}`)
    }
  }
})

test('A new row, name and licence in Sources would come on the screen by itself',()=>{
  assert.deepEqual(parse('<a href="x">Some &amp; One</a>, <a href="y">CC0 1.0</a>.'),[{text:'Some & One',name:true},{text:', CC0 1.0',name:false}])
})

test('Eight days, 24 hours each, up to the first full cut',()=>{
  assert.deepEqual(made.lengths.map(long),['2:49','8:18','11:13','18:38','20:04','26:12','31:08','36:04'])
  assert.equal(minutes,36)
  assert.equal(cut,'The first full cut');assert.equal(statement,'Fifteen days');assert.equal(how,'from the first message to this release')
  assert.equal(every,'A new edition is generated every morning.')
  const at=t=>moment(made.from.day,made.from.minutes+clockAt(t).minutes)
  assert.equal(at(cue.days[0]-1),'December 16, 1:57 PM')
  cue.days.forEach((t,i)=>assert.equal(at(t),'December '+(16+i)+', 1:57 PM'))
  assert.equal(at(cue.made),'December 24, 6:36 AM');assert.ok(span<8*1440)
  cue.days.forEach((t,i)=>assert.equal(long(lengthAt(i,t+cue.day)),long(made.lengths[i])))
  for(const phone of [true,false])for(const name of names){
    const words=signs(phone)[name].rows.map(r=>r.runs.map(x=>x.text).join('')).join(' ').trim()
    assert.equal(words,name==='made'?cut:name==='released'?statement+' '+how:'Every story in this film comes from AI News Daily. '+address+' '+every)
  }
})

test('The day and the length at the release come from their sources',()=>{
  // Day 15 runs from December 30, 1:57 PM, to December 31, 1:57 PM. The release is announced in it.
  const begins=k=>moment(made.from.day,made.from.minutes+(k-1)*1440)
  assert.equal(begins(released.day),'December 30, 1:57 PM');assert.equal(begins(released.day+1),'December 31, 1:57 PM')
  const count=['Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen'][released.day-8]
  assert.equal(released.says,count+' days');assert.equal(statement,released.says)
  assert.equal(chapters(lead,0,{ending:0,landing:0,whole:0,station:{year:0}},{astra:0,opus:0}).find(p=>/ of work$/.test(p.name)).name,released.says+' of work')
  // As long as the player says the film is.
  assert.equal(today,lead+length)
  const page=releasePage(readFileSync(new URL('../december.html',import.meta.url),'utf8'))
  assert.ok(page.includes('max="'+ +today.toFixed(3)+'"'),'the scrubber of the released page ends at '+today)
  // What is counted under and over the last tower begins at the first full cut and is there on the last chord.
  assert.equal(counted(cue.again),0);assert.equal(counted(cue.grown),1);assert.equal(raised(cue.again),0);assert.equal(raised(cue.grown),1)
  assert.ok(towers===8&&cue.grown<cue.madeEnd)
  const said=read('src/ending/says.json').year.map(([,text])=>text).join(' ')
  assert.ok(said.includes('day '+released.day+', '+long(today)+'. '+statement+', '+how+'.'),'node tools/ending/says.mjs')
  assert.doesNotMatch(said+statement+cut+how,/eight days/i)
})

test('The last tower has a real picture for every new window',async()=>{
  assert.equal(later,Math.ceil(today/each),'later.ts has too few pictures for the length of the film: art/ending/year/later.mjs')
  assert.equal(later-whole,fresh);assert.equal(cells,noted.length+fresh)
  // Those with a note were there already when the last day began: they do not fly.
  assert.ok(noted.every((n,i)=>n<Math.ceil(made.lengths.at(-2)/each)&&(!i||n>noted[i-1])))
  const {width,height}=await sharp(new URL('../public/ending/year/later.avif',import.meta.url).pathname).metadata()
  assert.deepEqual([width,height],[...size])
})

test('The second sign takes the place of the first on the chord, and neither lies over the other',()=>{
  const [,,go,gone]=times.made,[come,there]=times.released
  // As in letters.ts: a letter's place in the sweep, 0 to 1, when it has gone and when the next one lights up.
  for(let o=0;o<=1;o+=.05){
    const off=go+(o+.2)/1.25*(gone-go),on=come+(o+.03)/1.55*(there-come)
    assert.ok(on>=off-.02&&on<off+.12,'at '+o.toFixed(2)+': gone at '+off.toFixed(2)+', there at '+on.toFixed(2))
  }
  assert.ok(come<cue.again&&there>cue.again)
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
