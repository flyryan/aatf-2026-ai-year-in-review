import {player} from '../overture/player.ts'
import {scrollNotes} from '../overture/chapters.ts'
import {January,length} from './reel.ts'
import {cues} from './captions.ts'

player({
  length,cues,score:'january/score.m4a',playLabel:'Play January',startAt:52,
  load:January.load,
  ready(jump){
    const full=document.getElementById('full') as HTMLButtonElement
    full.disabled=false
    full.onclick=()=>jump(0)
    document.querySelectorAll<HTMLButtonElement>('[data-jump]').forEach(b=>b.onclick=()=>jump(Number(b.dataset.jump)))
  },
  notes(panel,t){
    const shot=[...panel.querySelectorAll<HTMLElement>('#chapterNotes [data-jump]')].reverse().find(b=>Number(b.dataset.jump)<=t)
    const pos=shot?.parentElement||document.getElementById('openingSource')
    scrollNotes(pos,12)
  }
})
