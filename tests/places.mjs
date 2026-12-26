import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {called,losable,clock,spoken,indexAt,months,stories,withParts,lasting,neighbour,notches,dots,place,speeds,faster,find,plain,wayBack} from '../src/overture/places.ts'
import {parts} from '../src/december/parts.ts'
import {start,at} from '../src/december/timing.ts'
import {duration,start as ending,landing,length as whole,at as station,stations} from '../src/ending/timing.ts'

// The page's own list, as a browser would hand it over.
function reader(page){
  const text=s=>s.replace(/<[^>]+>/g,'').replaceAll('&amp;','&')
  return {querySelectorAll:()=>[...page.matchAll(/<section[^>]*><button data-jump="([\d.]+)"[^>]*>(.*?)<\/button>(.*?)<\/section>/gs)].map(([,jump,label,rest])=>{
    const h=rest.match(/<h3>(.*?)<\/h3>/s),p=[...rest.matchAll(/<p(?! class="references")[^>]*>(.*?)<\/p>/gs)]
    return {dataset:{jump},textContent:text(label),closest:()=>({querySelector:()=>h&&{textContent:text(h[1])},querySelectorAll:()=>p.map(x=>({textContent:text(x[1])}))})}
  })}
}
const end={ending,landing,whole,station},guests={astra:start+at.astra,opus:start+at.opus}
const html=readFileSync('december.html','utf8')
const menu=page=>({options:[...page.match(/<select id="month">(.*?)<\/select>/s)[1].matchAll(/<option value="([\d.]+)"[^>]*>([^<]+)/g)].map(([,value,textContent])=>({value,textContent}))})
const year=months(menu(html)),all=stories(reader(html)),month=t=>year[indexAt(year,t)].name

test('months and stories come from Sources, each in its place',()=>{
  assert.deepEqual(year.map(m=>m.name).slice(0,3),['Opening','January','February'])
  assert.equal(all.length,html.match(/<section[^>]*><button data-jump=/g).length)
  assert.ok(all.every((s,i)=>s.title&&(!i||s.at>=all[i-1].at)))
  assert.ok(all.filter(s=>s.when).every(s=>/^[A-Z][a-z]{2} \d/.test(s.when)&&s.text))
})

test('the films and the pieces of the ending stand among the stories',()=>{
  const lead=32,moved=all.map(s=>({...s,at:s.at+lead*(s.at>0)}))
  const list=withParts(moved,parts(lead,duration,end,guests))
  assert.equal(list.find(s=>Math.abs(s.at-lead-start-at.astra)<1e-3).film,'Astra’s film, “The City That Answered”')
  assert.equal(list.find(s=>Math.abs(s.at-lead-start-at.opus)<1e-3).film,'Claude’s film, “Fourteen Lines”')
  // Both begin with a story, so neither is there twice.
  const own=parts(lead,duration,end,guests).filter(p=>!p.film&&!moved.some(s=>Math.abs(s.at-p.at)<1e-3))
  assert.equal(list.length,moved.length+own.length)
  assert.equal(new Set(list.map(s=>s.at)).size,list.length)
  assert.equal(list.find(s=>Math.abs(s.at-lead-ending-landing-station.names)<1e-3).title,'Credits')
  // A release that ends earlier leads nowhere behind its end.
  assert.ok(parts(lead,0,end,guests).every(p=>p.at<lead+ending))
  assert.equal(parts(lead,52.8,end,guests).filter(p=>p.at>=lead+ending).length,1)
})

test('another length moves everything, and a kept place stays inside the film',()=>{
  // The same page, 77 seconds longer, with a new month and a story in it.
  const longer=html.replace('</select>','<option value="1900">Ending</option></select>')
    .replace(/(<div id="reader">)/,'$1<section><button data-jump="1933.5">▶ 32:13 · Jan 1</button><h3>One more</h3><p>New.</p></section>')
  const more=months(menu(longer)),next=stories(reader(longer))
  assert.deepEqual(more.at(-1),{at:1900,name:'Ending'})
  if(next.length>all.length)assert.equal(next.at(-1).title,'One more')
  const at=year.map(m=>m.at)
  for(const length of [2232.8,2309.4]){
    const n=notches(at,length),d=dots([1637.6],length)
    assert.equal(n.match(/transparent calc/g).length,2*(at.length-1))
    assert.ok(d.includes((163760/length).toFixed(4).replace(/0+$/,'')+'%'))
  }
  assert.equal(place('1000.25',84,1901.6),1000.25)
  for(const bad of [null,'','NaN','abc','-5','1e9','83.9','1901.6','2300','Infinity','{"t":1000}'])assert.equal(place(bad,84,1901.6),undefined,bad)
  // A place in the longer film is none in a shorter one.
  assert.equal(place('1950',84,1978.2),1950)
  assert.equal(place('1950',84,1901.6),undefined)
})

test('nothing in the controls knows a length, a month or a second by heart',()=>{
  for(const file of ['src/overture/controls.ts','src/overture/guide/open.ts','src/overture/places.ts','src/december/parts.ts']){
    const code=readFileSync(file,'utf8').replace(/\/\/.*$/gm,'')
    assert.doesNotMatch(code,/2232|2309|37:12|1901|1951|1572|\b(37|38|50) min/,file)
  }
})

test('the next story, and the one before',()=>{
  const list=[{at:0},{at:84},{at:95},{at:104}]
  assert.equal(neighbour(list,84,1).at,95)
  assert.equal(neighbour(list,104,1),undefined)
  // Just come to a story: the one before. Further in: its beginning.
  assert.equal(neighbour(list,96,-1).at,84)
  assert.equal(neighbour(list,99,-1).at,95)
  assert.equal(neighbour(list,1,-1).at,0)
  // A link can ask for a hair less than a cut.
  assert.equal(indexAt(list,94.9998),2)
})

test('a story is found by any of its words, in any order',()=>{
  const one=find(all,'erdos',month)
  assert.ok(one.length>1&&one.every(f=>plain(f.story.title+f.story.text).includes('erdos')))
  // Headlines come first. What only the text says shows where it says so.
  const depth=one.map(f=>f.excerpt===undefined?0:1)
  assert.deepEqual(depth,[...depth].sort())
  for(const f of one)if(f.excerpt)assert.match(plain(f.excerpt),/erdos/)
  assert.deepEqual(find(all,'weights kimi',month).map(f=>f.story.at),find(all,'Kimi  WEIGHTS',month).map(f=>f.story.at))
  assert.ok(find(all,'november 20',month).length===0||find(all,'nov 20',month).length>0)
  assert.deepEqual(find(all,'zebra zzz',month),[])
  assert.deepEqual(find(all,'  ',month),[])
})

test('one way back for a whole search',()=>{
  const lost=wayBack(84,1900)
  assert.equal(lost.after(900),undefined,'nothing has played yet')
  lost.played(500)
  assert.equal(lost.after(505),undefined,'five seconds are no jump')
  assert.equal(lost.after(900),500)
  assert.equal(lost.after(1300),500,'however long somebody rests in between, the film has not played')
  assert.equal(lost.after(530),undefined,'they are back')
  lost.played(1230)
  assert.equal(lost.after(1500),1230,'a new search')
  lost.played(10);assert.equal(lost.after(900),undefined,'nobody has lost the opening')
  lost.played(1950);assert.equal(lost.after(900),undefined)
})

test('a place in the closing or the making-of can be found again, by the name in the list',()=>{
  const list=parts(0,duration,end,guests),last=ending,until=losable(list,last),told=withParts(all,list),lost=wayBack(84,until)
  const names=t=>called(told,t,last,()=>'December')
  assert.equal(names(last-1),'December')
  assert.equal(names(last+1),'The year turns to 2027')
  for(const [id] of stations.slice(0,-1)){
    const t=last+landing+station[id]+4
    lost.played(t);assert.equal(lost.after(500),t,id);assert.equal(names(t),list.find(p=>Math.abs(p.at-t+4)<1e-6).name)
  }
  // The film's last seconds, and its end screen.
  for(const t of [last+landing+station.dawn,whole]){lost.played(t);assert.equal(lost.after(500),undefined)}
  // A release that ends with the year.
  assert.equal(losable(parts(84,0,end,guests),last-5),last-5)
})

test('speeds and times in words',()=>{
  assert.equal(faster(1,1),1.25);assert.equal(faster(2,1),2);assert.equal(faster(.75,-1),.75)
  assert.ok(speeds.includes(1))
  assert.equal(clock(1318.01),'21:58');assert.equal(spoken(61),'1 minute 1 second');assert.equal(spoken(120),'2 minutes')
  assert.equal(lasting(57.6),'58 s');assert.equal(lasting(170),'2 min 50 s');assert.equal(lasting(120),'2 min')
})
