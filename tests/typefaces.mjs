import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {page} from './lib/page.mjs'

// Rules as the opening's style sheet has them, and a browser like Chrome. It fetches an address once,
// and a face that was lost stays broken: only a new rule makes a new one. When a rule changes, it lets
// go of all faces. What has come is back as soon as somebody asks, and what is on its way is shared.
// `how` says what becomes of a request: 'lost', 'silent' or anything else for a good one.
class Rule{
  constructor(text){this.cssText=text}
  get url(){return /url\("([^"]+)"\)/.exec(this.cssText)?.[1]}
  get style(){return {getPropertyValue:p=>new RegExp(p+':([^;}]+)').exec(this.cssText)[1]}}
}
const site='https://film.example/film/',path=url=>url.replace(site,'').replace('../','')
function browser(how){
  const asked=[],files=new Map(),faces=new Map(),added=[],put=(family,weight,file)=>new Rule(`@font-face{font-family:${family};src:url("../${file}") format("woff2");font-weight:${weight};font-display:swap}`)
  const sheet={href:site+'assets/film.css',cssRules:[{cssText:'body{margin:0}'},put('Gotham','900','black.otf'),put('Gotham','700','bold.otf'),put('"Work"','100 900','work.woff2')],
    deleteRule(i){this.cssRules.splice(i,1);faces.clear()},insertRule(text,i){this.cssRules.splice(i,0,new Rule(text));faces.clear()}}
  class Face{
    status='unloaded'
    constructor(family,src,{weight}){
      Object.assign(this,{family,weight,url:/url\("([^"]+)"\)/.exec(src)?.[1]})
      this.loaded=new Promise((yes,no)=>{this.end=ok=>{this.status=ok?'loaded':'error';ok?yes(this):no(Error('A network error occurred.'))}});this.loaded.catch(()=>{})
    }
    load(){
      if(this.status!=='unloaded')return this.loaded
      const file=this.url&&path(this.url)
      if(!files.has(file)){
        const one={all:[],end(ok){this.done=ok;if(!ok)files.delete(file);for(const f of this.all)f.end(ok)}},what=file&&how(file)
        files.set(file,one);if(file)asked.push(file)
        if(what!=='silent')setImmediate(()=>one.end(what!=='lost'))
      }
      const one=files.get(file)
      this.status='loading';if(one.done)this.end(true);else one.all.push(this)
      return this.loaded
    }
  }
  const face=rule=>{
    if(!faces.has(rule))faces.set(rule,new Face(rule.style.getPropertyValue('font-family'),rule.cssText,{weight:rule.style.getPropertyValue('font-weight')}))
    return faces.get(rule)
  }
  const all=()=>[...sheet.cssRules.filter(r=>r instanceof Rule).map(face),...added]
  const one=font=>{
    const [,weight,family]=/^(\d+) \d+px (\w+)$/.exec(font)
    return all().find(f=>{const [low,high=low]=f.weight.split(' ').map(Number);return f.family.replaceAll('"','')===family&&low<=weight&&weight<=high})
  }
  return {asked,sheet,Face,ends:(file,ok)=>files.get(file).end(ok),document:{baseURI:'https://film.example/',styleSheets:[{get cssRules(){throw Error('An extension put me here')}},sheet],querySelector:key=>key.includes('film-audio')?{content:'./audio/score.m4a'}:null,fonts:{
    [Symbol.iterator]:()=>all()[Symbol.iterator](),add:f=>{added.push(f)},delete:f=>added.splice(added.indexOf(f),1).length>0,check:font=>one(font).status==='loaded',async load(font){return [await one(font).load()]}
  }}}
}
const opened=async(t,name,how)=>{
  const b=browser(how)
  Object.assign(globalThis,{window:{},document:b.document,location:{search:''},CSSFontFaceRule:Rule,FontFace:b.Face,HTMLImageElement:class{}})
  t.after(()=>{for(const key of ['window','document','location','CSSFontFaceRule','FontFace','HTMLImageElement'])delete globalThis[key]})
  return {...b,...await import('../src/overture/stream.ts?'+name)}
}
const names=['900 36px Gotham','700 20px Gotham','500 16px Work'],pause=()=>new Promise(go=>setTimeout(go,5))
// Until something is so, but not for ever.
const until=async(what,so)=>{for(let i=0;!so();i++){if(i>400)assert.fail('Never: '+what);await pause()}}
const left=(document,n)=>until(n+' on their way',()=>[...document.fonts].filter(f=>f.status==='loading').length===n)
const inTime=(what,task)=>Promise.race([task,new Promise((_,no)=>setTimeout(no,3000,Error('Never: '+what)).unref())])
// What is asked for beside the page's own rules. The answer to a question can stay out.
function line(t,answers=()=>true){
  const sent=[]
  t.mock.method(globalThis,'fetch',async(url,{method='GET',signal})=>{
    sent.push(method+' '+path(url));await pause()
    while(!answers(method)){signal.throwIfAborted();await pause()}
    signal.throwIfAborted();return {ok:true,arrayBuffer:async()=>{}}
  })
  return sent
}
test('a typeface that is lost once is asked for once more, and the film begins',async t=>{
  let n=0
  const {asked,sheet,document,lettering,lettered,scene,need}=await opened(t,'once',url=>url.includes('black')&&!n++&&'lost'),painted=[]
  // The others are there at every moment in which something could be painted.
  lettering(names);scene(0,[],()=>painted.push([...document.fonts].map(f=>f.status).join(' ')))
  // Somebody else waits for the same ones, and isn't told that they are lost.
  await inTime('both',Promise.all([need(0,()=>{}),lettered(names)]))
  assert.deepEqual(painted,['loaded loaded loaded'])
  assert.deepEqual(asked,['black.otf','bold.otf','work.woff2','black.otf?retry=1'])
  // Everything else about the rule stays, and its place.
  assert.equal(sheet.cssRules[1].cssText,`@font-face{font-family:Gotham;src:url("${site}black.otf?retry=1") format("woff2");font-weight:900;font-display:swap}`)
  assert.equal(sheet.cssRules.length,4)
})
test('while one is asked for again, the film goes on in the others',async t=>{
  let lost=0
  const {document,asked,lettered}=await opened(t,'others',url=>url.startsWith('work')&&!lost++&&'lost')
  await lettered(names.slice(0,2));const states=[],{load}=document.fonts
  // Chrome has let go of them within the exchange. They are back before anybody else has a turn.
  t.mock.method(document.fonts,'load',font=>{if(states.length)states.push([...document.fonts].map(f=>f.status).slice(0,2).join(' '));return load(font)})
  states.push('');await lettered(names.slice(2))
  assert.ok(states.length>2);for(const s of states.slice(1))assert.equal(s,'loaded loaded')
  assert.deepEqual(asked,['black.otf','bold.otf','work.woff2','work.woff2?retry=1'])
})
test('a line that breaks loses all of them, one after the other, and each has its second try',async t=>{
  const {asked,ends,lettered}=await opened(t,'all',url=>!url.includes('?')&&'silent'),there=lettered(names)
  for(const file of ['black.otf','bold.otf','work.woff2']){await pause();ends(file,false)}
  await inTime('the second try',there)
  assert.deepEqual(asked,['black.otf','bold.otf','work.woff2','black.otf?retry=1','bold.otf?retry=2','work.woff2?retry=3'])
})
test('one that is lost again is asked for with the next press, and only that one',async t=>{
  let gone='lost'
  const {asked,lettering,scene,need}=await opened(t,'again',url=>url.includes('work')&&gone),painted=[]
  lettering(names);scene(0,[],()=>painted.push('there'))
  await assert.rejects(need(0,()=>{}),/network/)
  await assert.rejects(need(0,()=>{}),/network/)
  assert.deepEqual(painted,[]);gone=''
  await need(0,()=>{})
  assert.deepEqual(painted,['there'])
  assert.deepEqual(asked,['black.otf','bold.otf','work.woff2','work.woff2?retry=1','work.woff2?retry=1&retry=2','work.woff2?retry=1&retry=2&retry=3'])
})
test('one that falls silent: the first press asks whether the line is alive, the second fetches it, and more change nothing',async t=>{
  const {asked,document,lettering,scene,need,insist}=await opened(t,'silent',url=>url==='bold.otf'&&'silent'),painted=[],sent=line(t)
  lettering(names);scene(0,[],()=>painted.push('there'));const waits=need(0,()=>{})
  await left(document,1);assert.deepEqual(sent,[])
  for(let i=0;i<10;i++)void insist()
  for(let i=0;i<6;i++)await pause()
  assert.deepEqual(sent,['HEAD bold.otf?there']);assert.deepEqual(painted,[])
  for(let i=0;i<10;i++)void insist()
  await inTime('the scene',waits)
  assert.deepEqual(painted,['there'])
  assert.deepEqual(asked,['black.otf','bold.otf','work.woff2','bold.otf?retry=1'])
  assert.deepEqual(sent,['HEAD bold.otf?there','GET bold.otf?retry=1'])
})
test('one that is only slow comes by itself, and an impatient press doesn’t fetch it a second time',async t=>{
  const {asked,ends,document,lettering,scene,need,insist}=await opened(t,'slow',url=>url==='bold.otf'&&'silent'),painted=[],sent=line(t)
  lettering(names);scene(0,[],()=>painted.push('there'));const waits=need(0,()=>{})
  // The answer is there long before the typeface.
  await left(document,1);void insist();for(let i=0;i<6;i++)await pause()
  ends('bold.otf',true);await inTime('the scene',waits);void insist();await pause()
  assert.deepEqual(painted,['there'])
  assert.deepEqual(asked,['black.otf','bold.otf','work.woff2'])
  assert.deepEqual(sent,['HEAD bold.otf?there'])
})
test('as long as typefaces come one after the other, no press fetches one a second time',async t=>{
  const {asked,ends,document,lettering,scene,need,insist}=await opened(t,'coming',url=>!url.includes('?')&&'silent'),sent=line(t)
  const press=async()=>{void insist();for(let i=0;i<6;i++)await pause()},gets=()=>sent.filter(s=>s.startsWith('GET')).length
  lettering(names);scene(0,[]);const waits=need(0,()=>{})
  await left(document,3);await press()
  // One has come since the answer, so the press asks anew. One comes before that answer.
  ends('black.otf',true);await pause();void insist();ends('bold.otf',true);await press();assert.equal(gets(),0)
  // From here on nothing comes any more: a question, and then the last one is fetched.
  await press();assert.equal(gets(),0);await press();assert.equal(gets(),1)
  await inTime('the scene',waits);assert.deepEqual(asked,['black.otf','bold.otf','work.woff2','work.woff2?retry=1'])
})
test('when one comes while it is fetched again, the others are left alone',async t=>{
  let now=0
  const {ends,document,lettering,scene,need,insist}=await opened(t,'meanwhile',url=>!url.includes('?')&&'silent'),sent=line(t,method=>method==='HEAD'),wait=async()=>{for(let i=0;i<6;i++)await pause()}
  t.mock.method(performance,'now',()=>now)
  lettering(names);scene(0,[]);const waits=need(0,()=>{})
  await left(document,3);void insist();await wait();void insist();void insist();await wait()
  assert.deepEqual(sent,['HEAD black.otf?there','GET black.otf?retry=1'])
  // The line may have died meanwhile. Chrome only looks when something new goes out.
  now=10100;void insist();void insist();await wait();assert.deepEqual(sent.splice(2),['HEAD black.otf?there'])
  for(const file of ['black.otf','bold.otf','work.woff2']){ends(file,true);await wait()}
  await inTime('the scene',waits);assert.equal(sent.length,2)
})
test('a held key sends one question, and another only when Chrome would look after the line',async t=>{
  let now=0,alive=false
  const {document,lettering,scene,need,insist}=await opened(t,'held',url=>url==='bold.otf'&&'silent'),sent=line(t,()=>alive)
  t.mock.method(performance,'now',()=>now)
  lettering(names);scene(0,[]);const waits=need(0,()=>{})
  await left(document,1)
  for(;now<9900;now+=33)void insist()
  await pause();assert.equal(sent.length,1)
  now=10100;void insist();await pause();assert.equal(sent.length,2)
  alive=true;await until('an answer',()=>{void insist();return sent.some(s=>s.startsWith('GET'))});await inTime('the scene',waits)
  assert.deepEqual(sent,['HEAD bold.otf?there','HEAD bold.otf?there','GET bold.otf?retry=1'])
})
// The film can't be there before its typefaces are, so Play is pressed on a page that still waits.
test('on a link into the film, Play asks again for one that has fallen silent',async t=>{
  const {asked,document:its}=browser(url=>url==='bold.otf'&&'silent'),sent=line(t)
  Object.assign(globalThis,{CSSFontFaceRule:Rule,HTMLImageElement:class{}});t.after(()=>{delete globalThis.CSSFontFaceRule;delete globalThis.HTMLImageElement})
  const view=page(t,{document:{baseURI:its.baseURI,styleSheets:its.styleSheets,fonts:its.fonts,querySelector:key=>key.includes('film-audio')?{content:'./audio/score.m4a'}:key.startsWith('script')?{}:key.startsWith('.')?document.getElementById(key):null}})
  // The hosted page's few lines, which hear the first press before the player is there.
  const button=document.getElementById('start');button.querySelector=()=>({firstChild:{}})
  document.getElementById('soundtrack').play=async()=>{};document.getElementById('soundtrack').pause=()=>{}
  new Function(readFileSync('src/overture/early.js','utf8'))()
  const {lettering,scene}=await import('../src/overture/stream.ts'),{player}=await import('../src/overture/player.ts')
  lettering(names);scene(0,[])
  player({length:20,cues:[[0,'First']],playLabel:'Play',score:'score.m4a',load:async()=>({resize(){},prepare(){},frameAt(){}})})
  await left(its,1)
  view.press('start');await pause();await pause()
  assert.equal(button.disabled,false);assert.deepEqual(sent,[]);assert.equal(view.audio.paused,true)
  // As often as somebody likes: one question, and one more try once it's answered.
  await until('the film runs',()=>view.status()==='playing'||view.press('start'))
  assert.deepEqual(asked,['black.otf','bold.otf','work.woff2','bold.otf?retry=1'])
  // A press while the page takes it from the store may ask once more, but nothing is fetched twice.
  assert.equal(sent[0],'HEAD bold.otf?there');assert.deepEqual(sent.filter(s=>s.startsWith('GET')),['GET bold.otf?retry=1'])
})
test('one that no press brings either leaves the film to what the device has, and the real one begins with a scene',async t=>{
  let gone=true
  const {asked,sheet,document,lettering,scene,need,makeDo,ours,retype}=await opened(t,'never',url=>url.includes('bold')&&gone&&'lost'),painted=[]
  globalThis.CanvasRenderingContext2D=class{fillText(){}};t.after(()=>{delete globalThis.CanvasRenderingContext2D})
  const locals=()=>sheet.cssRules.filter(r=>r.cssText.includes('local(')).length,has=weight=>[...document.fonts].find(f=>f.family==='Gotham'&&f.weight===weight),wait=async()=>{for(let i=0;i<4;i++)await pause()}
  lettering(names);for(const at of [0,20,40])scene(at,[],()=>painted.push(at))
  // Lost while the page opened. Before somebody presses, nothing stands in for it.
  await assert.rejects(need(0,()=>{}),/network/);assert.equal(locals(),0)
  assert.equal(makeDo(),true);await need(0,()=>{})
  assert.deepEqual(painted,[0]);assert.equal(locals(),1);assert.match(sheet.cssRules.find(r=>r.cssText.includes('local(')).cssText,/font-family:Gotham;font-weight:700;size-adjust:97%;src:local\("Arial Bold"\)/)
  // What is measured now doesn't hold for good.
  assert.equal(document.fonts.check(names[1]),true);assert.equal(ours(names[1]),false)
  // It is only said once that a press has failed.
  assert.equal(makeDo(),false)
  need(0,()=>{});const before=asked.length;await wait();need(5,()=>{});await wait();assert.equal(asked.length,before)
  // The next scene asks once, however many pictures it has. This time it comes, and changes nothing yet.
  gone=false;await need(20,()=>{});need(21,()=>{});await wait();assert.equal(asked.length,before+1)
  const picture=(said,away=true)=>{retype(()=>away);if(said)new globalThis.CanvasRenderingContext2D().fillText(said);return locals()}
  for(const said of ['A','A',''])assert.equal(picture(said),1);assert.equal(has('700').url,undefined)
  // The last picture had no word in it, but there are some on the controls.
  assert.equal(picture('',false),1);assert.equal(picture('B'),0)
  assert.match(has('700').url,/bold/);assert.equal(has('700').status,'loaded');assert.equal(ours(names[1]),true)
  need(41,()=>{});need(5,()=>{});await wait();assert.equal(asked.length,before+1)
})
test('where the device has none of the names either, the film still plays',async t=>{
  const {sheet,document,lettering,scene,need,makeDo}=await opened(t,'nothing',url=>url.startsWith('local')||url.includes('bold')&&'lost'),painted=[]
  const face=[...document.fonts][0].constructor,load=face.prototype.load
  t.mock.method(face.prototype,'load',function(){if(this.url)return load.call(this);this.status='error';return Promise.reject(Error('No such file'))})
  lettering(names);scene(0,[],()=>painted.push('there'))
  await assert.rejects(need(0,()=>{}),/network/);makeDo();await need(0,()=>{})
  assert.deepEqual(painted,['there']);assert.equal(sheet.cssRules.filter(r=>r.cssText.includes('local(')).length,1)
})
// Nobody knows how wide the hand is that a device has. On a phone held upright the longest lines of the
// poem have little room beside them.
for(const [kind,perLetter] of [['wide',64],['narrow',20]])test(`a ${kind} hand of the device never makes a line wider than our own`,async t=>{
  const {sheet,document,lettered,makeDo}=await opened(t,'hand-'+kind,url=>url.includes('caveat')&&'lost'),{hand}=await import('../src/overture/faces.ts')
  sheet.insertRule('@font-face{font-family:Caveat;src:url("../caveat.woff2") format("woff2");font-weight:700;font-display:swap}',1)
  const measured=[],c={font:'',measureText(line){measured.push(line);assert.equal(c.font,'700 100px "Device Caveat"');assert.ok([...document.fonts].some(f=>f.family==='Device Caveat'&&f.status==='loaded'));return {width:line.length*perLetter}}}
  document.createElement=()=>({getContext:()=>c})
  await assert.rejects(lettered(['700 40px Caveat']),/network/);assert.equal(makeDo(),true);await lettered(['700 40px Caveat'])
  assert.deepEqual(measured,Object.keys(hand.Caveat))
  const rule=sheet.cssRules.find(r=>/font-family:Caveat/.test(r.cssText)).cssText,adjust=+/size-adjust:([\d.]+)%/.exec(rule)[1]
  if(kind==='narrow')assert.equal(adjust,69)
  else assert.ok(adjust>5&&adjust<69)
  for(const [line,own] of Object.entries(hand.Caveat))assert.ok(line.length*perLetter*adjust/1e4<=own,line)
  // What was measured with is gone again. Windows has two hands, and a slanted sans is the last way out.
  assert.ok(![...document.fonts].some(f=>/Device/.test(f.family)))
  const at=name=>{const i=rule.indexOf(`local("${name}")`);assert.ok(i>0,name);return i}
  assert.ok(at('Segoe Print Bold')<at('Ink Free')&&at('Ink Free')<at('Liberation Sans Italic')&&at('Ink Free')<at('Arial Italic'));assert.doesNotMatch(rule,/Comic/)
})
// What the scenes keep of the lettering. A request that has fallen silent leaves the page's own state
// at "loading" for good, even when the typeface has come another way. So each place asks for its own.
const paper=calls=>{
  const own={canvas:{},font:'',globalAlpha:1,measureText:s=>{calls.push(s);return {width:s.length*60,actualBoundingBoxAscent:70,actualBoundingBoxDescent:20}},getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0})}
  const step=new Proxy(()=>step,{get:(_,k)=>k===Symbol.toPrimitive?()=>0:step})
  return new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>step,set:(o,k,v)=>{o[k]=v;return true}})
}
const lettersOf=async(t,there)=>{
  const made=[],set=font=>there()&&/Jet|Gotham/.test(font),old=globalThis.document
  globalThis.document={fonts:{status:'loading',check:set},createElement:()=>{const c=paper([]);made.push(c);return {getContext:()=>c,addEventListener(){}}}}
  t.after(()=>{globalThis.document=old});return made
}
for(const [month,open] of [
  ['September',async()=>{const m=await import('../src/september/captions.ts?kept'),{at}=await import('../src/september/timing.ts');return c=>m.headline(c,1920,1080,at.fermat+3,false)}],
  ['October',async()=>{const m=await import('../src/october/captions.ts?kept'),{track}=await import('../src/october/cards.ts');return c=>m.layout(c,1920,1080,track[1].card)}],
])test(`${month} keeps the widths of its headlines from its own typefaces on, and none before`,async t=>{
  let there=false
  await lettersOf(t,()=>there)
  const draw=await open(),widths=()=>{const calls=[];draw(paper(calls));return calls.length}
  const n=widths();assert.ok(n>1);assert.equal(widths(),n)
  there=true;assert.equal(widths(),n);assert.ok(widths()<n)
})
test('the genome paints its letters once, when their typeface is there',async t=>{
  let there=false
  globalThis.Path2D=class{constructor(){return paper([])}};t.after(()=>{delete globalThis.Path2D})
  const made=await lettersOf(t,()=>there),{sky}=await import('../src/december/genome.ts?kept')
  const canvases=()=>{const n=made.length;sky({c:paper([]),w:1920,h:1080,x:960,y:540,k:1,a:{sidereal:{width:10,height:10}}},2);return made.length-n}
  assert.ok(canvases()>100);assert.ok(canvases()>100)
  there=true;const n=canvases();assert.ok(n&&n<=8,n+' letters');assert.equal(canvases(),0)
})
test('October goes on without its two hands when they are lost for good',async t=>{
  const old=globalThis.document
  globalThis.document={querySelector:()=>null,fonts:{load:async()=>{throw Error('A network error occurred.')},check:()=>false,[Symbol.iterator]:()=>[][Symbol.iterator]()},styleSheets:[],createElement:()=>({getContext:()=>paper([])})}
  t.after(()=>{globalThis.document=old})
  const {typefaces}=await import('../src/october/desks.ts?lost')
  await inTime('October',typefaces())
})
test('October’s two hands are asked for as the player opens, so its notebook finds them ready',()=>{
  const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
  const hands=/const hands=(\[[^\]]+\])/.exec(read('october/desks.ts'))[1]
  const open=/function open\(\)\{[\s\S]*?\n\}/.exec(read('december/player.ts'))[0]
  // Nothing waits for them there: the film starts without them.
  assert.ok(open.includes(`  if(streaming)lettered(${hands}).catch(()=>{})\n`))
})
