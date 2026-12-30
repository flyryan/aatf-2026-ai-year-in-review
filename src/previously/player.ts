import {player as play} from '../overture/player.ts'
import {loadArt} from '../overture/art.ts'
import {later,loadCels,prependScenes,scene,spread,streaming} from '../overture/stream.ts'
import {loadArticle,Article} from './article.ts'
import {Reading} from './screen.ts'
import {rewind,withRewind} from './timeline.ts'
import at from './times.json' with {type:'json'}

type Options=Parameters<typeof play>[0]
type Film=Awaited<ReturnType<Options['load']>>
type Lines=readonly (readonly [number,string])[]
// What comes behind the prologue. It can bring its insert and the lines that describe it.
type Months=Film&{descriptions?:Lines}
type Own=Omit<Options,'load'>&{load(canvas:HTMLCanvasElement):Promise<Months>}

export function player(options:Own){
  // Only this page's own controls can show how a picture is drawn.
  const lead=rewind?at.lead:0,tells=!!options.controls
  let film:Film|undefined,excerpt:Options['excerpt'],size:[number,number]|undefined,ready=false,within=false
  let tell:((lines:Lines)=>void)|undefined,told:Lines=[]
  async function months(canvas:HTMLCanvasElement){
    const months=await options.load(canvas),insert=months.excerpt??options.excerpt
    excerpt=insert&&{...insert,at:insert.at+lead}
    told=(months.descriptions??[]).map(([t,line])=>[t+lead,line]);tell?.(told)
    if(ready)months.prepare()
    film=months
    // The page may have been measured before they were there.
    if(size)months.resize(...size)
  }
  const describe:Options['ready']=(jump,how)=>{options.ready?.(jump,how);tell=how;how(told)}
  if(!rewind)return play({...options,ready:describe,async load(canvas){await months(canvas);return film!}})
  play({
    ...options,excerpt:undefined,length:options.length+lead,cues:withRewind(options.cues,tells),ready:describe,
    startAt:options.startAt?options.startAt+lead:0,
    async load(canvas){
      // A single file and a dev server have everything at once.
      if(!streaming)await months(canvas)
      const [art,room,pages]=await Promise.all([loadArt(),loadCels('may',['typing-room','empty-keys'] as const),loadArticle()])
      const ctx=canvas.getContext('2d',{alpha:false})!
      const article=new Article(pages),reading=new Reading(article,room,art,tells)
      prependScenes(lead)
      const photo=pages['happy-new-year']
      scene(-1,[photo])
      scene(0,[photo])
      scene(at.reveal,[photo,pages['looking-ahead']])
      // The page flies back to its beginning under the dark title and then scrolls past its
      // pictures. Four are seen from here on, the others from second 6.5 at the earliest, in every
      // shape of window. All are fetched long before. Only on a slow line can one of the others
      // still be missing for the few frames in which it flies by under the title.
      const first=[photo,...(['looking-ahead','hero-banner','funding-chart'] as const).map(name=>pages[name])]
      const others=Object.values(pages).filter(image=>!first.includes(image))
      scene(at.rewind,first)
      // If one is late, the film waits on the standing title and not while the page scrolls. How
      // much is fetched before the film starts still goes by the moment they are first seen.
      scene(at.startScroll-.05,Object.values(pages),undefined,-1,6.4)
      // Each of the others is drawn once before, or it would cost the frame in which it is first
      // seen. That is done while the title stands. If it were done on the cover already, Chrome
      // would shrink some of them from that copy during the flight, one step of 255 beside today.
      scene(6.4,Object.values(pages),pause=>spread(article.unpack(canvas.width,canvas.height,others),pause),at.title+.6)
      scene(at.exit,[photo,pages['looking-ahead'],...Object.values(room),art.desk,art.stock,art.crest,art.trendai])
      if(streaming)later(lead,()=>months(canvas))
      return {
        get excerpt(){return excerpt},
        resize(w,h){size=[w,h];canvas.width=w;canvas.height=h;film?.resize(w,h);reading.resize(ctx,w,h)},
        prepare(){ready=true;film?.prepare()},
        // Once more after a jump back out of the year, so that its months put away what they hold.
        prepareNext(t){if(t>=lead||within)film?.prepareNext?.(t-lead);within=t>=lead},
        frameAt(t,low=false){
          if(t>=lead){film?.frameAt(t-lead,low);return}
          film?.leave?.()
          ctx.save()
          reading.draw(ctx,canvas.width,canvas.height,t,low)
          ctx.restore()
        }
      }
    }
  })
}
