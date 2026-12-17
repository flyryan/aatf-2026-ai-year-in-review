import {player} from '../overture/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {length as marchStart} from '../february/reel.ts'
import {March,length} from './reel.ts'
import {cues} from './captions.ts'
import {prepareGame} from './play.ts'

// The review cover starts at the opening. The offline chapter proof
// keeps its existing March-first controls, including keyboard playback.
const review=document.getElementById('chapters')!==null
player({
  length,cues,score:'march/score.m4a',
  playLabel:review?'Play film':'Play March',startAt:review?0:marchStart,
  async load(canvas){
    const scene=await March.load(canvas)
    prepareGame(scene.playset)
    return scene
  },
  ...chapterNotes()
})
