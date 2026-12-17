import {player} from '../overture/player.ts'
import {February,length} from './reel.ts'
import {cues} from './captions.ts'

import {chapterNotes} from '../overture/chapters.ts'

player({
  length,cues,score:'february/score.m4a',playLabel:'Play February',startAt:92,
  load:February.load,
  ...chapterNotes()
})
