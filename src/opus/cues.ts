import sonnet from '../../art/opus/sonnet.json' with {type:'json'}

// Fourteen lines of ten syllables. At one syllable to a beat that is 35
// bars, and 56 seconds on the film's clock. The film, the score and the
// captions all read the same beats.
export const beat=60/sonnet.bpm
export const duration=sonnet.duration
// One bar before beat 0, from -1.6 to 0 on this clock. The page lies there and
// the instructions can be read before the tune sets in.
export const {prelude}=sonnet
export const {credit,lines}=sonnet
export const at=(beats:number)=>beats*beat
export const verse=lines.map(({rows})=>rows.map(row=>row.map(w=>w.text).join(' ')).join(' '))

// What each line does, for anyone who can't see the picture.
const actions=[
  'The page swells into a hill and a paper house drops on top.',
  'Its window lights up and smoke rises from the chimney.',
  'Rain falls. On “stop” every drop hangs still in the air.',
  'The drops fall. A road rolls out of the door, down the hill and off across the page.',
  'Each one folds up out of the paper.',
  'The trunk climbs out of the frame. Skunky looks up, and up.',
  'Skunky lowers it on a thread and it swings.',
  'Snowflakes open in the air and drift down over the town.',
  'The colour drains away. Every surface was handwriting all along.',
  'Old lines about hills, each in its own hand, lift off the hillside and glow.',
  'A small figure made of handwriting, a book held over their head, runs up the hill through the rain and into the house.',
  'The rain is written lines too, and it sounds like pencils. At the lit window someone writes, and what they write streams out into the dark.',
  'The colour comes back and the doors open one after another.',
  'The whole town stands on a page with fourteen lines of writing. Skunky holds out the pencil.'
]

// What a listener or a screen reader needs, on the film's local clock.
export const cues:[number,string][]=[
  [-prelude,'A red paper plane lands on a dark desk and unfolds into a blank page. '+credit],
  ...lines.map(({base},i):[number,string]=>[Math.max(3.2,at(base-.5)),
    (i===0?'Instructions appear on the page. ':i===8?'Claude answers. ':'')+verse[i]+(actions[i]?' '+actions[i]:'')]),
  [52.4,'The next line is empty and a cursor blinks on it. Someone types “A train.” A teal paper train folds up from the page, and rails run out ahead of it.'],
  [at(137.5),'As the train pulls away, a railway station folds up around it like the next page of a pop-up book.']
]
