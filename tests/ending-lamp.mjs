// The lamp and the pressed word, without a graphics card: src/ending/lamp.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import sharp from 'sharp'
import {createServer} from 'vite'

globalThis.Path2D??=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())
const {cues,second,held,pushed}=await load('/src/ending/lamp/cues.ts'),{needs}=await load('/src/ending/lamp/shown.ts'),{view,make}=await load('/src/ending/lamp/index.ts')
const {at,lasts}=await load('/src/ending/timing.ts'),{files,fits,next}=await load('/src/ending/files.ts')
const source=readFileSync('src/ending/lamp/index.ts','utf8'),near=(a,b,by=1e-6)=>Math.abs(a-b)<by
const station=make({}),lines=(await import('../src/ending/says.json',{with:{type:'json'}})).default.lamp
const shapes=[[1920,1080],[1440,1080],[390,844],[360,800],[1194,2560]]

// What Ryan wrote, as he has approved it. A changed word needs his yes again.
const notes=[
  ['ask1','1:42 AM','I recommend feeding a keyframe to Seedance and getting an animation of that.'],
  ['ask2','9:58 AM','Maybe we have it be a switch to flip?'],
  ['ask3','10:31 AM','He is flipping it on, and he needs to flip it off.'],
  ['ask4','11:35 AM','Could you show me a grid of potential examples ranging from lighter to the outside border being gone ...?'],
  ['ask5','11:43 AM','I like this one. In the middle.'],
  ['ask6','11:44 AM','I do think you might need to do a light study ... If you can make it realistically only show when the light hits it properly, that’d be really cool ... Maybe Blender can help with that ...?'],
  ['ask7','2:20 PM','Any way we could show the paper and light up the imprint with a firework hitting in the background?']]
const need=text=>1.5+text.split(/\s+/).filter(w=>/\w/.test(w)).length/2.5

test('his seven notes stand there word for word, on screen and for the screen reader',()=>{
  for(const [id,time,text] of notes){
    const call=source.match(new RegExp(`ask\\('${id}',(\\d+),(.*),(?:big|phone\\?\\.\\d+:\\.\\d+|\\.1),(?:small|\\.\\d+)\\)`)),minutes=+call[1]
    const h=Math.floor(minutes/60),clock=(h%12||12)+':'+String(minutes%60).padStart(2,'0')+(h<12?' AM':' PM')
    assert.equal(clock,time,id)
    for(const phone of [true,false])assert.equal(new Function('phone','return '+call[2])(phone).join(' '),text,id)
    assert.equal(lines.filter(([,said])=>said.includes('December 25, '+time+'')&&said.includes('“'+text+'”')).length,1,id+' is said once')
  }
  assert.equal(source.match(/yield\* ask\(/g).length,notes.length)
})
test('there is time to read every note, with motion and without',()=>{
  notes.forEach(([id,,text],i)=>{
    const [from,written,until]=cues[id]
    assert.ok(from<written&&written<until);assert.ok(until-from>=need(text)-.02,id+' has '+(until-from).toFixed(2)+' of '+need(text)+' s')
    if(i)assert.ok(from>=cues[notes[i-1][0]][2],id+' waits for the one before')
    // Without motion single pictures stand there. Those with the whole note, one after the other:
    let held=0;station.stills.forEach(([a,shows],k)=>{if(shows>=written&&shows<=until)held+=(station.stills[k+1]?.[0]??lasts.lamp)-a})
    assert.ok(held>=need(text),id+' stands '+held.toFixed(2)+' s without motion')
  })
})
test('what is said is up to date',()=>assert.deepEqual(JSON.parse(JSON.stringify(station.says)),lines))
test('all four put out the lamp on one beat, and the word shows on the first of a bar',()=>{
  assert.equal(JSON.parse(readFileSync('art/ending/landing/cues.json','utf8')).lampOff,22.08)
  assert.ok(near(cues.click/.4,Math.round(cues.click/.4)));assert.ok(near(cues.burst/3.2,Math.round(cues.burst/3.2)));assert.ok(near(cues.burst-cues.rocket,1.6))
  assert.ok(near(second(cues.click),22.08));assert.ok(second(cues.click-.02)<22.08&&second(cues.click+.05)>22.08);assert.ok(held(cues.click-.01)<22.08&&held(cues.click+.08)>22.08)
  for(let t=0;t<27;t+=1/60){assert.ok(second(t)>=21.4&&second(t)<=22.78);assert.ok(pushed(t)>=0&&pushed(t)<=23)}
  // Before that nobody touches the light: no leaf goes past the moment in which it goes out.
  for(let t=0;t<cues.click-.001;t+=1/60)assert.ok(second(t)<22.08&&held(t)<22.08,'dark too early at '+t)
})
test('the camera never leaps, and comes from films and goes to year',()=>{
  assert.ok(near(at.lamp,at.films+lasts.films));assert.ok(near(at.year,at.lamp+lasts.lamp))
  for(const [w,h] of shapes){
    let was,step
    for(let t=-1.6;t<=lasts.lamp+2;t+=1/60){
      const v=view({t,w,h}),p=[...v.position];assert.ok([...p,...v.target,v.fov,v.blur,v.focus].every(Number.isFinite))
      const d=v.target.map((x,i)=>x-p[i]),long=Math.hypot(...d),n=[...p,...d.map(x=>x/long),v.fov/60]
      if(was){const go=n.map((x,i)=>x-was[i]);assert.ok(Math.hypot(...go.slice(0,3))<.17,`${w}x${h} at ${t}`);assert.ok(Math.hypot(...go.slice(3,6))<.06,`${w}x${h} turns at ${t}`)
        if(step)assert.ok(Math.hypot(...go.slice(0,6).map((x,i)=>x-step[i]))<.03,`${w}x${h} jerks at ${t}: `+Math.hypot(...go.slice(0,6).map((x,i)=>x-step[i])));step=go}
      was=n
    }
  }
})
test('every picture of the leaves is there, belongs to one shape or both, and is on the card only while it is due',async()=>{
  assert.deepEqual(files.lamp.map(f=>f.split('/').pop()).sort(),readdirSync('public/ending/lamp').sort())
  const size={};for(const f of readdirSync('public/ending/lamp')){const m=await sharp('public/ending/lamp/'+f).metadata();size[f.slice(0,-5)]=m.width*m.height*4}
  for(const [own,other,aspect] of [['wide','phone',16/9],['phone','wide',.46]]){
    const plan=needs(own),used=plan.flatMap(p=>[p.file,...p.moves?[p.moves]:[]]).sort()
    assert.deepEqual(files.lamp.filter(f=>fits(f,aspect)).map(f=>f.split('/').pop().slice(0,-5)).sort(),used,'ahead comes what '+own+' shows')
    assert.ok(!used.some(n=>n.endsWith('-'+other)))
    let most=0;for(let t=-22;t<lasts.lamp;t+=.1)most=Math.max(most,plan.filter(p=>t>=p.from-p.lead&&t<p.to).reduce((n,p)=>n+size[p.file]*(p.fine?4/3:1)+(p.moves?size[p.moves]:0),0))
    // All four move at once, so all four have to be there. This is what that takes, and no more.
    assert.ok(most<190e6,own+': '+(most/1e6).toFixed(0)+' MB at once')
    for(const p of plan)assert.ok(p.lead>=2.2,p.id+' has time to come')
    // While `films` still leaves, only the first leaf is on the card.
    assert.deepEqual(plan.filter(p=>p.from-p.lead<4.9&&p.to>-1.6).map(p=>p.id),['study'])
  }
})
test('the leaf “In the film” shows the page that his monitor shows in the closing',()=>{
  const read=file=>JSON.parse(readFileSync(file,'utf8'))
  assert.deepEqual(read('art/ending/lamp/closing.json'),read('src/ending/landing/eve.json'),'run node art/ending/lamp/closing.mjs')
})
test('after a jump the files from there on come first, and what lies before it at the end',()=>{
  const all=Object.entries(files).flatMap(([id,names])=>names.map(name=>({id,name}))),order=t=>{const left=[...all],ids=[];while(left.length){const f=next(left,t,16/9);if(!f)break;left.splice(left.indexOf(f),1);if(ids.at(-1)!==f.id)ids.push(f.id)}return ids}
  // Whoever watches from the start gets them as they are written down.
  assert.deepEqual(order(-30),Object.keys(files))
  assert.deepEqual(order(at.lamp+10).slice(0,5),['lamp','landing','year','names','dawn'])
  // What is seen within half a minute goes before the landing.
  assert.deepEqual(order(at.lamp+40).slice(0,3),['lamp','year','landing'])
  assert.deepEqual(order(at.swirl+3).slice(0,2),['landing','pool']);assert.equal(order(at.pool-9)[0],'pool');assert.equal(order(at.dawn+3)[0],'dawn')
})
test('whoever turns the phone gets the files for the new shape from then on',()=>{
  const left=Object.entries(files).flatMap(([id,names])=>names.map(name=>({id,name}))),wide=16/9,tall=.46,got=[]
  const take=(n,aspect)=>{for(let f;n-->0&&(f=next(left,at.lamp+10,aspect));){left.splice(left.indexOf(f),1);assert.ok(fits(f.name,aspect),f.name);got.push(f.name)}}
  const own=k=>files.lamp.filter(f=>f.includes('-'+k+'.')),lamp=files.lamp.filter(f=>fits(f,wide)).length
  take(lamp-1,wide);assert.ok(!own('phone').some(f=>got.includes(f)))
  take(own('phone').length,tall);assert.deepEqual(got.slice(-own('phone').length),own('phone'))
  // It ends once all that this shape needs is there.
  take(Infinity,tall);assert.ok(left.length&&left.every(f=>!fits(f.name,tall)));assert.equal(new Set(got).size,got.length)
})
test('after a jump the lamp waits for what the next seconds show, and for nothing that it wouldn’t fetch yet',()=>{
  const text=readFileSync('src/ending/lamp/shown.ts','utf8');assert.match(text,/p\.from-\(fresh\?Math\.min\(p\.lead,3\):1\)/)
  const credits=readFileSync('src/ending/credits.ts','utf8');assert.match(credits,/this\.stands\(p,shown,!on\)/)
})
test('the light study says which light it had',()=>{
  // Its pictures go from the firework's height to his lamp's, evenly in the length of a shadow.
  const text=readFileSync('art/ending/lamp/light.py','utf8')
  assert.match(text,/TOP=\{'wide':60,'tall':61\}/);assert.match(text,/np\.linspace\(cot\(12\),cot\(TOP\),steps\)/)
  const readme=readFileSync('art/ending/lamp/README.md','utf8');assert.equal(readme.match(/`[0-9a-f]{64}`/g).length,4)
  assert.match(readFileSync('art/ending/lamp/light.sh','utf8'),/\$s 18 /)
})
