// The release has a 32-second lead. Editorial source times, cues and past
// studies stay on the original clock, including fractional musical downbeats.
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import timings from '../src/previously/times.json' with {type:'json'}
import article from '../src/previously/article.json' with {type:'json'}
import layers from '../art/riemann/layers.json' with {type:'json'}
import take from '../art/riemann/numberphile.json' with {type:'json'}
import release from '../src/ending/release.json' with {type:'json'}
import {ends,landing,start as over} from '../src/ending/timing.ts'

export const {lead}=timings
// Where this release ends: with December, with the landing behind it, or with
// the landing and the credits. One word in src/ending/release.json decides it.
// FILM_ENDS tries another one without touching that file.
export const last=process.env.FILM_ENDS||release.ends
if(!Object.hasOwn(ends,last))throw Error('Choose where the film ends: '+Object.keys(ends).join(', '))
export const extra=last==='december'?0:ends[last]
// The whole sound of December with what follows it.
export const sound=()=>last==='december'?'december/review.m4a':last==='landing'?'ending/landing.m4a':'ending/review.m4a'
export const pages=article.filter(r=>r.kind==='image').map(({txt})=>'previously/'+txt+'.jpg')
// A local preview must leave the approved site, offline film and score
// intact, including when running the two packaging scripts directly.
const chapter=['november','december'].find(name=>process.argv.includes('--'+name))
export const site=process.env.REVIEW_OUTPUT||(chapter?'working/'+chapter+'/site':'working/overture/site')
const preview=site.match(/^working\/(november|december)\/site$/)?.[1]
export const featureDir=preview?'working/'+preview+'/film':'working/film'
export const filmFile=join(preview?featureDir:'','AATF-2026-Film.html')
export const master=join(featureDir,'score.m4a')
// Claude's film only needs a line here if it borrows a recording.
export const credit=(december=false)=>['riemann',
  ...(december?['astra',...(existsSync('art/opus/credit.txt')?['opus']:[])]:[])]
  .map(name=>readFileSync('art/'+name+'/credit.txt','utf8').trim()).join('\n')
// Its two typefaces ship from October on, where a notebook is written in them.
export const typefaces=['caveat','newsreader']

// Use the same inventory for the offline proof and the hosted manifest.
// All other November images are already present in earlier chapters.
export async function novemberMedia(hosted=false){
  const [{assets:opening},{assets:ending}]=await Promise.all([
    import('../src/november/workshop/index.ts'),import('../src/november/finale/index.ts')
  ])
  const files=[take.movie]
  const sets={
    'november/workshop':opening['november/workshop'],
    'november/finale':ending['november/finale'],
    riemann:[...layers.backgrounds,...layers.overlays,'numberphile']
  }
  for(const [folder,names] of Object.entries(sets))for(const name of names){
    const file=folder+'/'+name
    files.push(file+'.webp')
    if(hosted&&(folder!=='riemann'||name==='numberphile'))files.push(file+'.avif')
  }
  return files
}
// As the player's own clock: a second counts once it is over.
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60+1e-6)).padStart(2,'0')
export const iso=t=>'PT'+Math.floor(t/60)+'M'+ +(t%60).toFixed(3)+'S'
// What comes after December has a place of its own in Sources and on the cover. `End` is
// the short form there. Without WebGL 2 the player takes all of it out again.
const chapterName='Ending'
const later=t=>Number(t)===0?'0':String(Number(t)+lead)

export function releasePage(html){
  const old=Number(html.match(/id="position"[^>]+max="([\d.]+)"/)?.[1])
  // Only December runs on. The earlier cuts end where they always did.
  const more=old===over?extra:0,seconds=+(old+lead+more).toFixed(3)
  if(!old||!html.includes(iso(old)))throw Error('Missing cut duration')
  const page=html
    .replace('</head>','  <meta name="film-rewind" content="'+lead+'">\n'+(more?'  <meta name="film-ends" content="'+last+'">\n':'')+'  <link rel="stylesheet" href="./src/previously/poster.css">\n</head>')
    .replace('2026</span><br>AI Year','2026</span><br> AI Year')
    .replace('Skunky at his desk in the AI News Daily newsroom.','Skunky celebrates under fireworks spelling 2027. Play rewinds to 2026.')
    .replace('Skunky starts with the last line of AATF’s 2025 review. “2026 will be faster.”','AATF’s 2025 review ended with “2026 will be faster.” The opening revisits the illustrations and excerpts from that page.')
    .replace('max="'+old+'"','max="'+seconds+'"')
    .replace('0:00 / '+clock(old),'0:00 / '+clock(seconds))
    .replace(iso(old)+'">'+clock(old),iso(seconds)+'">'+clock(seconds))
    .replace(/(<option value=|data-sources=|data-jump=)"([\d.]+)"/g,(_,attr,t)=>attr+'"'+later(t)+'"')
    .replace(/<button data-jump="([\d.]+)" aria-label="Play [^<]+<span [^>]+>▶<\/span> \d+:\d+/g,
      (button,time)=>button.replace(/\d+:\d{2}/g,clock(Math.round(Number(time)))))
  if(!page.includes('data-jump="'+(lead+52)+'"')||!page.includes(iso(seconds)))throw Error('Check the January seam')
  return more?withEnding(page):page
}
function withEnding(page){
  const at=+(over+lead).toFixed(3),places=[[at,chapterName],...last==='credits'?[[+(at+landing).toFixed(3),'Credits']]:[]]
  const section='\n<div data-sources="'+at+'" data-ending hidden>\n'+places.map(([t,name])=>
    '<section><button data-jump="'+t+'" aria-label="Play '+clock(t)+' · '+name+'"><span aria-hidden="true">▶</span> '+clock(t)+' · '+name+'</button></section>').join('\n')+'\n</div>'
  const close='\n    </div>\n  </dialog>\n  <script type="module"'
  const full=page.replace('</option></select>','</option><option value="'+at+'" data-ending>'+chapterName+'</option></select>')
    .replace(', November and December"',', November, December and the ending"').replace(close,()=>section+close)
  if(full.split('data-ending').length!==3||!full.includes('December and the ending"'))throw Error('Check the ending in Sources')
  return full
}

// Use stream copy on an AAC packet boundary. Both tracks share the same
// 48 kHz stereo master here. copyts preserves the encoder's priming packet.
export function joinScore(source,duration,out=master){
  if(!/^([a-z]+)\/(review|score|landing)\.m4a$/.test(source))throw Error('Unexpected chapter score')
  mkdirSync(dirname(out),{recursive:true})
  const probe=file=>{
    const info=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','a:0',
      '-show_entries','stream=codec_name,channels,sample_rate,start_time,duration,nb_frames:format_tags=comment','-of','json',file]))
    return {...info.streams[0],comment:info.format?.tags?.comment}
  }
  const intro='public/previously/intro.m4a'
  const body='public/'+source
  const first=probe(intro),second=probe(body),end=Number(first.duration),resume=end-lead
  for(const track of [first,second]){
    if(track.codec_name!=='aac'||track.channels!==2||+track.sample_rate!==48000||+track.start_time!==0)
      throw Error('Expected stereo 48 kHz AAC')
  }
  if(resume!==16||resume*48000%1024||end*48000%1024||Math.abs(+second.duration+lead-duration)>.001)
    throw Error('Check the cut before joining audio')
  const list=['file '+intro,'duration '+end,'file '+body,'inpoint '+resume].join('\n')+'\n'
  // The concat demuxer drops the second input's global attribution.
  // The ending carries December's sound and with it all of its credits.
  const comment=source==='december/review.m4a'||source.startsWith('ending/')?credit(true):source==='november/review.m4a'?credit():null
  execFileSync('ffmpeg',['-v','error','-y','-copyts','-protocol_whitelist','file,pipe','-f','concat','-safe','0',
    '-i','pipe:0','-c:a','copy','-avoid_negative_ts','disabled','-movflags','+faststart',
    ...(comment?['-metadata','comment='+comment]:[]),out],
    {input:list.replaceAll('file public/','file file:public/')})
  const result=probe(out)
  if(comment!==null&&result.comment!==comment)throw Error('Missing Riemann score and interview credit')
  if(Math.abs(+result.duration-duration)>.001||+result.nb_frames!==+second.nb_frames+lead*48000/1024||+result.start_time!==0)
    throw Error('The joined score must retain every original frame after the handoff')
}

export function filmCover(html,included){
  const name=included.at(-1)[0].toUpperCase()+included.at(-1).slice(1)
  // Use the same start times as Sources. The local review file keeps
  // the latest month first. The public player leads with the whole film.
  const months=[...html.matchAll(/<option value="(\d+)">([A-Za-z]+)<\/option>/g)].slice(1)
  if(months.map(m=>m[2].toLowerCase()).join()!==included.join())throw Error('Chapter list changed')
  // Keep full accessible names and 44px targets when the row needs abbreviations.
  const label=name=>months.length<6||name.length<=3 ? name :
    '<span>'+name.slice(0,3)+'<span class="suffix">'+name.slice(3)+'</span></span>'
  const buttons=months.map(([,start,name])=>'<button data-jump="'+start+'" aria-label="Play from '+name+'" disabled>'+label(name)+'</button>')
  const [,end,ending]=html.match(/<option value="([\d.]+)" data-ending>(\w+)<\/option>/)??[]
  if(ending)buttons.push('<button data-jump="'+end+'" data-ending aria-label="Play the '+ending.toLowerCase()+'" disabled>'+label(ending)+'</button>')
  const full=html.match(/<button id="full"[^>]*>[^<]*(<time .*?<\/time>)<\/button>/)?.[1]
  if(!full?.includes('datetime='))throw Error('Check film duration')
  html=html.replace(' · '+name+'</title>','</title>')
    .replace(/<time .*?<\/time>/,full)
    .replace(/<button id="full".*?<\/button>/,'<nav id="chapters" aria-label="Start at a month'+(ending?' or the '+ending.toLowerCase():'')+'">'+buttons.join('')+'</nav>')
  if(!html.includes('id="chapters"')||html.includes('id="full"')||!html.includes(full))throw Error('Check cover controls')
  return html
}
