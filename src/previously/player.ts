import {player as play} from '../overture/player.ts'
import {loadArt} from '../overture/film.ts'
import {loadCels,prependScenes,scene} from '../overture/stream.ts'
import {loadArticle,Article} from './article.ts'
import {Reading} from './screen.ts'
import {rewind,withRewind} from './timeline.ts'
import at from './times.json' with {type:'json'}

export function player(options:Parameters<typeof play>[0]){
  if(!rewind)return play(options)
  const {lead}=at
  play({
    ...options,length:options.length+lead,cues:withRewind(options.cues),
    excerpt:options.excerpt&&{...options.excerpt,at:options.excerpt.at+lead},
    startAt:options.startAt?options.startAt+lead:0,
    async load(canvas){
      const [film,art,room,pages]=await Promise.all([
        options.load(canvas),loadArt(),loadCels('may',['typing-room','empty-keys'] as const),loadArticle()
      ])
      const ctx=canvas.getContext('2d',{alpha:false})!
      const reading=new Reading(new Article(pages),room,art)
      prependScenes(lead)
      const photo=pages['happy-new-year']
      scene(-1,[photo])
      scene(0,[photo])
      scene(at.reveal,[photo,pages['looking-ahead']])
      scene(at.rewind,Object.values(pages))
      scene(at.exit,[photo,pages['looking-ahead'],...Object.values(room),art.desk,art.stock,art.crest,art.trendai])
      return {
        resize(w,h){film.resize(w,h);reading.resize(ctx,w,h)},
        prepare(){film.prepare()},
        prepareNext(t){if(t>=lead)film.prepareNext?.(t-lead)},
        frameAt(t,low=false){
          if(t>=lead){film.frameAt(t-lead,low);return}
          film.leave?.()
          ctx.save()
          reading.draw(ctx,canvas.width,canvas.height,t,low)
          ctx.restore()
        }
      }
    }
  })
}
