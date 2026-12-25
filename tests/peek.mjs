import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import sharp from 'sharp'
import {createServer} from 'vite'
import {across,width,height,gap,length,sheets,files,file,pictureAt,corner,timeAt,centre,onThumb,place,label,thumb} from '../src/overture/peek.ts'
import {length as chapters,start,at} from '../src/december/timing.ts'
import {lead,last,extra} from '../tools/previously-film.mjs'
import {start as ending,landing,at as station} from '../src/ending/timing.ts'
import says from '../src/ending/says.json' with {type:'json'}
import {choose,step,longest,slack} from '../tools/peek/choose.mjs'
import {filmType} from '../worker/paths.mjs'

const again='The film changed. Draw its scrubber pictures again: npm run peek (docs/releases.md)'

test('the time under the pointer is the one a click gives, up to both ends',()=>{
  for(const [left,wide] of [[0,320],[57.6,1324.8],[16,358],[208.5,411]]){
    const rail={left,width:wide,max:length}
    // The thumb stops half its width short of each end, so the last 7px agree.
    for(const x of [left-40,left,left+thumb/2])assert.equal(timeAt(x,rail),0)
    for(const x of [left+wide-thumb/2,left+wide,left+wide+40])assert.equal(timeAt(x,rail),length)
    assert.equal(timeAt(left+wide/2,rail),length/2)
    for(let i=0;i<=200;i++){
      const t=Math.round(100*length*i/200)/100
      assert.ok(Math.abs(timeAt(centre(t,rail),rail)-t)<1e-6)
    }
    for(let x=left;x<left+wide;x++)assert.ok(timeAt(x+1,rail)>=timeAt(x,rail))
  }
})

test('a pointer on the thumb shows the time a press there keeps',()=>{
  // Measured in Chrome and WebKit, on a rail at 57.6 px and a thumb at 400.25.
  const rail={left:57.6,top:40,width:1324.8,height:30,max:length}
  const t=length*(400.25-57.6-7)/(1324.8-14)
  const on=(x,y)=>onThumb(x,y,t,rail)
  assert.deepEqual([392,393,407,408].map(x=>on(x,55)),[false,true,true,false])
  assert.deepEqual([47,48,61,62].map(y=>on(400,y)),[false,true,true,false])
  // Its corners are round, and part of a pixel counts as all of it.
  assert.deepEqual([[394,49],[395,50],[404,59],[406,61]].map(p=>on(...p)),[false,true,true,false])
  assert.equal(on(393.9,55),true)
})

test('the picture follows the pointer and stops at the margins',()=>{
  assert.equal(place(700,240,58,1382),580)
  assert.equal(place(60,240,58,1382),58)
  assert.equal(place(1380,240,58,1382),1142)
  // There the time below it still reaches the pointer, up to its corner.
  assert.equal(place(100,48,58,298),76)
  assert.equal(place(65,48,58,298),58)
  assert.equal(label(0),'0:00')
  assert.equal(label(1571.99),'26:11')
})

test('the pictures were drawn for a film of this length',()=>{
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,again)
  near(length,chapters+extra+lead)
  const page=readFileSync('december.html','utf8')
  near(length,Number(page.match(/id="position"[^>]+max="([\d.]+)"/)[1])+extra+lead)
})

test('every sheet is there, holds all of its pictures and can be served',async()=>{
  assert.deepEqual(readdirSync('public/peek').sort(),files.map(f=>f.slice(5)),again)
  for(const [i,{from,shown}] of sheets.entries()){
    const {width:w,height:h,format}=await sharp('public/'+file(i)).metadata()
    assert.deepEqual([w,h,format],[across*(width+2*gap),Math.ceil(from.length/across)*(height+2*gap),'heif'],file(i))
    // The last picture and its margin fit.
    const [x,y]=corner(from.length-1)
    assert.ok(x+width+gap<=w&&y+height+gap===h)
    assert.equal(from.length,shown.length)
    // The Worker that serves the film only changes in a rollout of its own.
    assert.equal(filmType(file(i)),'image/avif')
  }
})

const all=sheets.flatMap(({from,shown},sheet)=>from.map((t,cell)=>({sheet,cell,from:t,shown:shown[cell]})))
all.forEach((p,i)=>{p.to=all[i+1]?.from??length})
test('each picture is drawn inside the stretch of film it stands for',()=>{
  assert.equal(all[0].from,0)
  for(const {sheet,cell,from,to,shown} of all){
    assert.ok(from<to&&shown>=from&&shown<to,file(sheet)+' '+cell+' '+JSON.stringify({from,shown,to}))
    assert.ok(to-from<=longest+step+.01,'Too long at '+from)
    for(const t of [from,shown,(from+to)/2,to-.001])assert.deepEqual(pictureAt(t),{sheet,cell},'At '+t)
    // A link can ask for a hair less than a cut and still lands after it.
    if(from)assert.deepEqual(pictureAt(from-2e-4),{sheet,cell})
  }
  assert.deepEqual(pictureAt(length),{sheet:sheets.length-1,cell:sheets.at(-1).from.length-1})
})

test('no picture reaches across a cut into another scene',async()=>{
  // The descriptions pull in the whole story, so load them as the player does.
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',
    optimizeDeps:{noDiscovery:true},logLevel:'error'})
  let cues
  try{
    const [{descriptions},{withRewind}]=await Promise.all(
      ['/src/december/copy.ts','/src/previously/timeline.ts'].map(path=>server.ssrLoadModule(path)))
    cues=withRewind(descriptions).map(c=>c[0])
  }finally{await server.close()}
  assert.ok(cues.length>250)
  // The ending says its own lines, where the film goes on into it.
  if(extra)for(const [id,lines] of Object.entries(says)){
    const from=id==='landing'?0:last==='credits'?landing+station[id]:undefined
    if(from!==undefined)cues.push(...lines.map(([t])=>lead+ending+from+t))
  }
  for(const cue of cues.filter(c=>c>0)){
    // Many scenes hand over in a move of up to a second around the cue.
    const turn=all.findLast(p=>p.from<=cue+slack+step)
    assert.ok(turn.from>=cue-slack-step,'The film changes at '+cue+', the pictures don’t. '+again)
  }
  // Claude's film opens on a hard cut. Not one frame may leak across it.
  const cut=lead+start+at.opus,{sheet,cell}=pictureAt(cut)
  assert.ok(Math.abs(sheets[sheet].from[cell]-cut)<5e-4,'It starts at '+sheets[sheet].from[cell]+'. '+again)
  assert.ok(sheets[sheet].shown[cell]>=cut)
  const before=pictureAt(cut-.01)
  assert.ok(sheets[before.sheet].shown[before.cell]<cut-.01)
})

test('the drawing tool puts a new picture on every cut, however short the scene',async()=>{
  // Three flat scenes, one of them half a second long, and one slow fade.
  const colour=t=>t<3.1?20:t<3.6?200:t<9?90:90+Math.min(1,(t-9)/8)*60
  const picks=await choose({from:0,to:20,cues:[3.1,3.6,9],sketch:async times=>
    times.map(t=>Buffer.alloc(300,colour(t)))})
  const starts=picks.map(p=>p.from)
  for(const cut of [3.1,3.6])assert.ok(starts.includes(cut),cut+' in '+starts)
  for(const [i,{from,shown}] of picks.entries()){
    const to=picks[i+1]?.from??20
    assert.ok(shown>=from&&shown<to)
    for(const cut of [3.1,3.6])assert.ok(to<=cut||from>=cut)
  }
})
