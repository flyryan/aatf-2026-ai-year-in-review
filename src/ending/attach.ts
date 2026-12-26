import {Ending} from './reel.ts'
import {after} from './after/index.ts'
import {files,next as following} from './files.ts'
import {stations,at,landing} from './timing.ts'
import {address,busy,streaming} from '../overture/stream.ts'
import says from './says.json' with {type:'json'}
import type {December} from '../december/reel.ts'

// All that waits until the film's last minutes. `join.ts` fetches it.
type Part='landing'|'credits'
interface Page{length:number,from:number,capture:boolean,describe(cues:[number,string][]):void}

export async function attach(screen:HTMLCanvasElement,december:December,part:Part,{length,from,capture,describe}:Page){
  const film=new Ending(screen,december,part)
  describe([...says.landing as [number,string][],...part==='credits'?stations.flatMap(([id])=>(says[id] as [number,string][]).map(([t,text]):[number,string]=>[landing+at[id]+t,text])):[]])
  if(capture){
    await film.everything()
    Object.assign(window,{film,shown:()=>film.shown})
    return film
  }
  after(film,{length,credits:part==='credits'?from:Infinity,part})
  if(streaming)void ahead(part,from,()=>Number((document.getElementById('position') as HTMLInputElement).value))
  return film
}

// The files come before anybody needs them, one after another, and always after
// the film's own. The landing's at once. The credits' when the landing begins.
const rest=(ms:number)=>new Promise(go=>setTimeout(go,ms))
async function ahead(part:Part,from:number,now:()=>number){
  // The landing also shows a picture of the prologue.
  const left=[...Object.entries(files),['landing',['previously/happy-new-year.jpg']] as const].flatMap(([id,names]:readonly [string,readonly string[]])=>id==='landing'||part==='credits'?names.map(name=>({id,name})):[])
  for(;;){
    while(busy()||document.hidden)await rest(200)
    const next=following(left,now()-from,innerWidth/innerHeight)
    if(!next)return
    if(next.id!=='landing'&&now()<from-landing){await rest(500);continue}
    left.splice(left.indexOf(next),1)
    // Only into the browser's own cache. Whoever needs it unpacks it.
    await fetch(address(next.name),{priority:'low'}).then(r=>r.blob()).catch(()=>rest(2000))
  }
}
