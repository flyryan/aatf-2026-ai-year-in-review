import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// The station of the two films, without a graphics card.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())

test('road and river lie on the rising hill as the town’s own code lays them',async()=>{
  const {ribbon,road,river,drape,Land}=await load('/src/opus/land.ts'),{stock}=await load('/src/opus/kit.ts'),{Strip}=await load('/src/ending/films/strip.ts')
  const land=new Land(stock(0x8fbb7c,0x2f6244)),paper=stock(1,1)
  for(const [path,width] of [[road,.95],[river,s=>1.7+.35*Math.sin(s*.5)]]){
    const mesh={geometry:ribbon(path,width,.04,paper).geometry()},own=ribbon(path,width,.04,paper).geometry(),strip=new Strip(mesh)
    for(const beat of [9.55,10.3,11,12.7,16]){
      land.pose(beat);drape(own,land.field);strip.lay(land.field,beat)
      for(const [name,most] of [['position',1e-5],['normal',1e-4]]){
        const a=mesh.geometry.attributes[name].array,b=own.attributes[name].array
        assert(a.every((v,i)=>Math.abs(v-b[i])<most),name+' at beat '+beat)
      }
    }
  }
})
test('the hill rests until it rises, and rests again',async()=>{
  const {Land}=await load('/src/opus/land.ts'),{stock}=await load('/src/opus/kit.ts'),land=new Land(stock(1,1))
  land.pose(9.55);const flat=land.field.slice();land.pose(3)
  assert.deepEqual(land.field,flat)
})
test('both films stand on the same clock as the score',async()=>{
  const {lasts,at}=await load('/src/ending/timing.ts'),{heard,taps,town,whale}=await load('/src/ending/films/clock.ts'),{camera}=await load('/src/ending/films/view.ts')
  assert.equal(at.films,134.4);assert.equal(lasts.films,28.8)
  assert.equal(taps.length,5)
  assert(whale.dive<=town.write[0]&&town.rise<lasts.films)
  for(let t=-1.6;t<16;t+=.05)assert(Number.isFinite(heard(t)))
  for(const [w,h] of [[1280,720],[1680,720],[590,1280]])for(let t=-1.6;t<=lasts.films+3;t+=.1){
    const v=camera({t,lasts:lasts.films,time:at.films+t,w,h,phone:w<h,low:false})
    assert([...v.position,...v.target,v.fov].every(Number.isFinite),'camera at '+t)
  }
})

test('every version in Look around has its picture, and no picture is left over',async()=>{
  const {stories}=await load('/src/ending/after/stories.ts'),{readdirSync}=await import('node:fs')
  const wanted=stories.flatMap(s=>s.says.map((_,i)=>`${s.id}-${i+1}.webp`))
  assert.deepEqual(readdirSync('public/ending/films').filter(f=>f.endsWith('.webp')).sort(),wanted.sort())
})

test('the credits name what the licences ask for, and every logged recording',async()=>{
  const {credits}=await load('/src/ending/after/sources.ts'),{readFileSync,readdirSync}=await import('node:fs')
  for(const part of ['Wilkins, Seetharaman, Wahl and Pardo (2018)','https://doi.org/10.5281/zenodo.1442513','https://creativecommons.org/licenses/by/4.0/','Modified:','https://github.com/thepok/epic-choir','three.js authors','SIL Open Font License 1.1'])assert.ok(credits.includes(part),part)
  const link=/https:\/\/(?:freesound\.org\/people\/[^/ ]+\/sounds\/\d+\/|bigsoundbank\.com\/[a-z0-9-]+\.html)/g
  const logs=readdirSync('art',{recursive:true}).filter(f=>/\.(md|json|txt)$/.test(f)).map(f=>readFileSync('art/'+f,'utf8')).join('\n')
  const missing=[...new Set(logs.match(link))].filter(url=>!credits.includes(url))
  assert.deepEqual(missing,[],'run python3 art/ending/films/recordings.py')
})

test('the one long piece of preparation waits for the train to settle, and for nothing that stands still',async()=>{
  const {calm}=await load('/src/ending/films/clock.ts'),{at}=await load('/src/ending/timing.ts'),{cues}=await load('/src/ending/music/place.ts')
  const run=(from,rate)=>{let ms=0;const now={value:100+at.music+from},steps=calm(now,()=>ms);while(!steps.next().done){ms+=1000/rate;now.value+=1/rate}return now.value-100-at.music}
  for(const rate of [30,60,120])for(const from of [cues.second-1.5,cues.second,cues.drawn]){const t=run(from,rate);assert.ok(t>=cues.drawn+.6-1e-6&&t<cues.drawn+.7,from+' at '+rate)}
  assert.equal(run(15,60),15)
  let ms=0,n=0;const still=calm({value:100+at.music+cues.second},()=>ms);while(!still.next().done){ms+=16;assert.ok(++n<20)}
})
