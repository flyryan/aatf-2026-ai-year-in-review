// Is the film ready to go out with its landing and its credits? Everything the
// release does and everything a visitor can do at the join. It works in a copy
// without .git, on a machine with a graphics card, and never in the checkout:
//   node tools/ending/ready.mjs [step or part …]
// Four parts can run side by side, each in a copy of its own:
//   draw     types, all tests, descriptions, scrubber pictures     10 minutes
//   visit    the site, the release's own check, every way through the join   5
//   whole    the site, and the film from its first second to its last   45
//   github   the release's steps on two cores without a graphics card, timed:
//            taskset -c 0,1 node tools/ending/ready.mjs github   8
// `whole` listens for every halt, so it runs when the machine has nothing else to do.
// What `draw` had to write again stays in the copy: src/ending/says.json,
// public/peek and art/peek.
import {spawn,execFileSync} from 'node:child_process'
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync,createWriteStream} from 'node:fs'
import {run} from 'node:test'
import sharp from 'sharp'

if(existsSync('.git'))throw Error('Only in a copy: see the first lines of this file')
const asked=process.argv.slice(2)
const out='working/ready/'+(asked.length===1?asked[0]:'some'),word='src/ending/release.json'
mkdirSync(out,{recursive:true})
// The one word that lets the film run on.
writeFileSync(word,'{"ends":"credits"}\n')
const {sound,lead,extra}=await import('../previously-film.mjs'),{start,duration,landing}=await import('../../src/ending/timing.ts')
const length=start+duration+lead,joins=start+lead,read=f=>readFileSync(f,'utf8')

const rows=[],began=Date.now()
const row=(name,ok,said,took)=>{
  rows.push([ok?'ok ':'RED',name,said,took]);console.log(rows.at(-1).join('  '))
  writeFileSync(out+'/result.txt',rows.map(r=>r.join('  ')).join('\n')+'\n')
}
// One command, its whole output in a file, its last lines in the table.
const does=(name,command,{env={},say=t=>t.trim().split('\n').at(-1)}={})=>new Promise(done=>{
  const since=Date.now(),file=createWriteStream(out+'/'+name.replace(/\W+/g,'-')+'.log');let text=''
  const p=spawn(command[0],command.slice(1),{env:{...process.env,...env}})
  for(const s of [p.stdout,p.stderr])s.on('data',d=>{file.write(d);text+=d})
  p.on('close',code=>{file.end();row(name,code===0,say(text,code).slice(0,300),Math.round((Date.now()-since)/1000)+' s');done({ok:code===0,text})})
})
const node=(...a)=>[process.execPath,...a]
const wrong=t=>{const i=t.search(/^WRONG|^AssertionError|^\w*Error/m);return i<0?t.trim().split('\n').at(-1):t.slice(i).split('\n').slice(0,4).join(' | ')}

// Who answers for a red test.
const lanes={'ending-landing':'landing','ending-score':'score','ending-names':'names','ending-year':'names','ending-films':'films','ending-snow':'snow','ending-music':'swirl','ending-swirl':'swirl','ending-pool':'pool','ending-dawn':'dawn',ending:'hall','ending-reel':'hall','ending-join':'hall',peek:'the scrubber pictures'}
const lane=f=>{const n=f.split('/').at(-1).replace(/\.mjs$/,'');return lanes[n]??n.split('-')[0]}
const tests=async(files,name)=>{
  const since=Date.now(),red=[];let passed=0
  // A file's own test only repeats what is red inside it.
  for await(const {type,data} of run({files,concurrency:8})){
    if(type==='test:pass'&&data.details?.type!=='suite')passed++
    if(type==='test:fail'&&data.details?.error?.failureType!=='subtestsFailed')red.push({file:(data.file??'').split('/').at(-1),name:data.name,why:String(data.details?.error?.cause?.message??data.details?.error?.message??'').replace(/\s+/g,' ').slice(0,260)})
  }
  const seen=red.filter(r=>r.name!==r.file&&!/^\/|^tests\//.test(r.name)||!red.some(o=>o!==r&&o.file===r.file))
  writeFileSync(out+'/'+name+'.log',seen.map(r=>lane(r.file)+' | '+r.file+' | '+r.name+'\n    '+r.why).join('\n')+'\n')
  row(name,!seen.length,passed+' pass, '+seen.length+' red'+(seen.length?': '+[...new Set(seen.map(r=>r.file+' ('+lane(r.file)+')'))].join(', '):''),Math.round((Date.now()-since)/1000)+' s')
  return [...new Set(seen.map(r=>'tests/'+r.file))]
}
const seconds=f=>Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f],{encoding:'utf8'}))

let red=[]
const steps={
  types:()=>does('types',['npx','tsc','--noEmit'],{say:(t,c)=>c?t.trim().split('\n').filter(l=>/error/.test(l)).length+' errors: '+t.trim().split('\n')[0]:'no errors'}),
  // As it came, before anything is written again.
  async tests(){red=await tests(readdirSync('tests').filter(f=>f.endsWith('.mjs')).map(f=>'tests/'+f),'tests')},
  // What a screen reader hears, asked of the parts themselves.
  async says(){
    const file='src/ending/says.json',before=JSON.parse(read(file)),{ok}=await does('says',node('tools/ending/says.mjs'))
    if(!ok)return
    const after=JSON.parse(read(file)),other=Object.keys(after).filter(id=>JSON.stringify(after[id])!==JSON.stringify(before[id]))
    row('descriptions were up to date',!other.length,other.length?'written again: '+other.map(id=>id+' ('+(before[id]?.length??0)+' to '+after[id].length+' lines)').join(', '):'nothing changed','')
  },
  // Every small picture above the scrubber anew, and which sheets had grown old.
  async peek(){
    const old=out+'/peek-before',list='art/peek/pictures.json',was=JSON.parse(read(list))
    rmSync(old,{recursive:true,force:true});cpSync('public/peek',old,{recursive:true})
    const {ok}=await does('scrubber pictures drawn',node('--experimental-strip-types','tools/peek.mjs'))
    if(!ok)return
    // What a hand on the rail saw every half second, before and now. The cuts may
    // lie elsewhere. What counts is the picture: a share of the sheet that shows
    // something else is a sheet that has grown old.
    const now=JSON.parse(read(list)),stale=[],{across,width:w,height:h,gap}=now
    const cells=async(folder,sheets,i)=>{
      const file=folder+'/'+String(i).padStart(2,'0')+'.avif'
      if(!sheets[i]||!existsSync(file))return
      const {data,info}=await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject:true})
      return t=>{
        const c=Math.max(0,sheets[i].from.findLastIndex(f=>f<=t)),x=c%across*(w+2*gap)+gap,y=Math.floor(c/across)*(h+2*gap)+gap,to=[]
        for(let v=4;v<h;v+=8)for(let u=4;u<w;u+=8){const o=((y+v)*info.width+x+u)*3;to.push(data[o],data[o+1],data[o+2])}
        return to
      }
    }
    for(const i of now.sheets.keys()){
      const [a,b]=await Promise.all([cells(old,was.sheets,i),cells('public/peek',now.sheets,i)])
      if(!a){stale.push(i+' (new)');continue}
      let other=0,all=0
      for(let t=i*120+.25;t<Math.min((i+1)*120,now.length);t+=.5){
        const [p,q]=[a(t),b(t)];all++
        if(p.reduce((s,v,k)=>s+Math.abs(v-q[k]),0)/p.length>12)other++
      }
      if(other>all*.06)stale.push(i+' ('+Math.round(100*other/all)+'% other)')
    }
    row('scrubber pictures were up to date',!stale.length,stale.length?'drawn again, two minutes a sheet: '+stale.join(', '):'all '+now.sheets.length,'')
  },
  // Too short or too long, the sound would stop every other check in its first
  // second. So it is red here, and the rest runs on it with silence at its end.
  sound(){
    // The file begins with January's film. The build puts the rewind in front.
    const file='public/'+sound(),want=start+extra,is=seconds(file),ok=Math.abs(is-want)<.001
    row('sound is as long as the film',ok,is.toFixed(2)+' of '+want.toFixed(2)+' s'+(ok?'':', waits for score; a stand-in from here on'),'')
    if(ok)return
    const made=out+'/stand-in.m4a'
    execFileSync('ffmpeg',['-v','error','-y','-i',file,'-af','apad','-t',String(want),'-map_metadata','0','-c:a','aac','-b:a','128k','-movflags','+faststart',made])
    renameSync(made,file)
  },
  async again(){if(red.length)await tests(red,'red tests again, with those written anew')},
  site:()=>does('site built as the release does it',['npm','run','review:site'],{say:wrong}),
  // The release's own check: the file for offline, then the page as it is served.
  offline:()=>does('check-film, the offline film',node('tools/check-film.mjs'),{say:wrong}),
  hosted:()=>does('check-film, the served page',node('tools/ending/join/check.mjs'),{say:wrong}),
  upright:()=>does('check-film, the served page upright',node('tools/ending/join/check.mjs'),{env:{FILM_SIZE:'550x950'},say:wrong}),
  // The second pair is a phone that saves power: 30 pictures a second.
  play:()=>Promise.all(['1280x720','390x844'].flatMap(s=>[
    does('plays from the first second to the last '+s,node('tools/ending/join/play.mjs',out+'/whole-'+s,s,'0','3000'),{say:wrong}),
    does('at 30 pictures a second from December to the end '+s,node('tools/ending/join/play.mjs',out+'/thirty-'+s,s,String(joins-60),'500'),{env:{RATE:'30'},say:wrong})])),
  still:()=>Promise.all(['1280x720','390x844'].map(s=>does('plays over the join with less motion '+s,node('tools/ending/join/play.mjs',out+'/still-'+s,s,String(joins-60),'140'),{env:{STILL:'1'},say:wrong}))),
  async use(){for(const s of ['1280x720','390x844','820x1180'])await does('pause, drag, Sources, Look around, replay '+s,node('tools/ending/join/use.mjs',out+'/use-'+s,s),{say:wrong})},
  async jumps(){
    const at=[joins-80,joins-.5,joins,joins+.4,joins+30,joins+landing-.5,joins+landing,joins+landing+60,joins+landing+130,joins+landing+220,length-6,length-.5].map(t=>t.toFixed(1))
    for(const s of ['1280x720','390x844'])await does('a new visitor at twelve places '+s,node('tools/ending/join/jumps.mjs',out+'/jumps-'+s,s,...at),{say:t=>/WRONG/.test(t)?t.split('\n').filter(l=>/WRONG/.test(l)).join(' | '):t.trim().split('\n').length+' places stand'})
  },
  over:()=>does('from the landing into the credits, upright, wide and turned',node('tools/ending/join/over.mjs',out+'/over'),{say:wrong}),
  async back(){for(const s of ['1280x720','390x844'])await does('jumps back, and leaves before a place stands '+s,node('tools/ending/join/back.mjs',out+'/back-'+s,s),{say:wrong})},
  end:()=>does('end screen in sixteen sizes',node('tools/ending/join/end.mjs',out+'/end'),{say:wrong}),
  hop:()=>does('ninety jumps, then two rounds through the ending',node('tools/ending/join/hop.mjs'),{say:wrong}),
}
// Lists inside a part run side by side.
const parts={draw:['types','tests','says','peek','sound','again'],visit:['sound','site',['offline','hosted','upright'],['use'],['jumps','end'],['over','back','hop']],whole:['sound','site','still','play']}
const known=s=>{if(!steps[s])throw Error('Parts: '+Object.keys(parts).join(' ')+' github. Steps: '+Object.keys(steps).join(' '));return steps[s]}
if(asked[0]==='github'){
  // The steps of .github/workflows/film.yml. There the tests and the film are checked side
  // by side. The publisher ends its check after ten minutes, and each job after twenty.
  await steps.says();steps.sound()
  await does('GitHub: npm test',['npm','test'],{say:t=>t.split('\n').filter(l=>/^(#|ℹ) (pass|fail) /.test(l)).join(' ')})
  for(const s of ['site','offline','hosted'])await steps[s]()
}else for(const name of asked.length?asked:Object.keys(parts)){
  const list=parts[name]??[name],alone=list.filter(s=>!Array.isArray(s)),beside=list.filter(Array.isArray)
  for(const s of alone){await known(s)();if(s==='site'&&rows.at(-1)[0]==='RED'){beside.length=0;break}}
  await Promise.all(beside.map(async some=>{for(const s of some)await known(s)()}))
}
const bad=rows.filter(r=>r[0]==='RED')
console.log('\n'+rows.map(r=>r.join('  ')).join('\n')+'\n\n'+(bad.length?bad.length+' RED':'Ready to go out')+', '+Math.round((Date.now()-began)/60000)+' min')
process.exitCode=bad.length?1:0
