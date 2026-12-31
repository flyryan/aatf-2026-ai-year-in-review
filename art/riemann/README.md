# Riemann · November 19–21

A standalone 2:46 scene for the November chapter. All times here start at
the first frame on the river. The [edit](edit.json) gives the timing in
seconds. The [source list](../../riemann.html#notes) travels with the
viewer. Keep it and the [music credit](credit.txt) in the full cut.

## Where to join the scene

Carry the preceding story’s momentum into the reflections on the water.
The opening ten bars accelerate from roughly 138 to 169 beats per minute.
As the coaster becomes October’s observatory, let the pub fade away.
The strings swell in the pause after “Who knows?”
The switch clicks at 0:28.46. The picture goes black at 0:29.
Let the last chord die away naturally in the hall. After a quiet beat,
“36 days later…” appears at 0:31. Only a faint echo remains under the
words. The chirp introduces the post at 0:34. The fifth note of the
theme arrives with the footnote at 0:50.

Leave space after the certification. At 2:00, pinpoints of light form
“PROVED” around the rose window. Let the flight run without captions after Ken Ono’s reaction.
Skunky passes the light from his paw to the bow and the central spire
answers. The camera is still moving at 2:46. For the next shot, start
from that last frame and carry the E major pulse across the join.

The [score](../../tools/riemann-score.py) places the final downbeat
at 2:44.660. The beat is 427.5 ms long.
Bring the next cue in under the sustained E major chord on beat two
at 2:45.0875, before the standalone fade begins at 2:45.343. The next
downbeat falls 370 ms into the following shot.

The [listening guide](foley/README.md) covers individual sound cues.

## Caption plan

The [captions and accessible descriptions](../../src/riemann/story.ts)
follow one question from the pub to the proof. Times below use the
standalone cut. The two clocks measure different things. **36 days**
separate the interview from the announcement. **Six weeks** is the
time [Alpöge and Claude spent on the problem](https://www.theguardian.com/technology/2026/nov/21/anthropic-riemann-hypothesis-solved-claude-ai).

| Time | Picture | What the viewer learns |
| --- | --- | --- |
| 0:00 | Pub and coaster | How long would a proof take? Jack Thorne’s guess of ten years sets up his return. |
| 0:13 | Blue shutters | October’s partial result left the full question open. |
| 0:19 | Numberphile | Let Tao describe what further progress might take. His last words lead into the switch. |
| 0:31 | Black screen, then the post | Hold “36 days later…” alone. Armstrong shares the news. The paper dissolves to reveal Alpöge’s words and credit. |
| 0:58 | The dial counts 167 years | In 1859 Riemann thought the points lined up. That gives “prove it” a specific meaning. |
| 1:05.75 | Gold light | “Anthropic mathematician Levent Alpöge spent six weeks trying to prove it” |
| 1:08 | Red light | “with Claude.” Leave the burst of light free of type. |
| 1:14 | The paper birds cross | “He combined two ideas from a simpler problem.” |
| 1:16.5 | The red bird passes the gold one | “Then Claude pulled ahead.” |
| 1:20 | The birds fly into the observatory | Give the finish to [Alpöge in his own words](https://alpo.ge/remark.pdf). His name here is the signature on the quote. |
| 1:26 | Skunky’s eye and the crystal | Thorne’s disbelief recalls the coaster. Saha’s “if correct” raises the question of verification. |
| 1:37 | The hall lights up | Show how Claude checked the work in Lean. The lights count files. The larger number counts lines. |
| 1:46 | The checks and the rose window | People checked the question. Independent programs checked the proof. Show the dated certification before the particles spell “PROVED.” |
| 2:07 | Primes and branching paths | Start with a count anyone can check. Explain what changes for larger counts and for results that relied on the hypothesis. |
| 2:23 | The city at dawn | Ken Ono gets the last word. Let the remaining flight play without text. |

## Editorial continuity

- The pub comes from Jack Thorne’s account. The coaster and the interior
  are illustrations. No one in the pub is identified by their likeness.
- The two blue lines recall [October’s partial result](../../src/october/shutters.ts).
  They remain apart. The [Numberphile excerpt](numberphile.json) runs
  from 0:19.20 to 0:28.16. Tao speculated about further progress in
  2050. He left the timing of a full proof open. The 36 days measure
  the interval from the interview’s publication to the announcement.
- Scott Armstrong shared the announcement. Levent Alpöge wrote it. The
  camera moves from the post to a sentence set in the original PDF’s
  letterforms. Over 3.5 seconds the paper comes apart in the wake of a
  soft shadow. Each letter turns white as its part of the page darkens.
  The name follows a second later. Only then does the camera approach
  the footnote. [The extraction script](../../tools/riemann-note.mjs)
  takes a local copy of the PDF and preserves its footnote marker.
- The dial traces the 167 years since 1859. On the reverse, [two lights](../../src/riemann/partners.ts)
  draw a rose window together. Gold starts the pattern and red races ahead.
  This illustrates how Alpöge described working with Claude. At 1:11.30
  the two paths meet, the catch snaps and a burst of sparks clears the
  brass rim. Both lights spiral to the spot where the swallows take off.
- The blue shutters return from October.
  The two birds stand for the collaborators. Each light in the hall
  represents one published file. The routes and buildings illustrate how
  other results depended on the hypothesis. The windows, streets and six
  forks carry no numerical claim.
- The November 21 certification follows the independent checks.
  It comes a day after the initial claim.

## Rebuild and review

Run from the repository root. The shipped paintings and AAC are already
in the repository. Open `AATF-2026-Riemann.html` after building to
watch locally. The player works offline. For a quick review, append
`#t=12` for October and Tao, `#t=28` for the blackout, `#t=65` for the
two lights, `#t=112` for the certification or `#t=149` for the last flight.

```sh
npm run riemann
npm test
node tools/check-riemann.mjs
node tools/check-riemann.mjs --webkit
node tools/check-riemann.mjs --canvas
```

The player checks use local Chrome and Playwright WebKit. They exercise
the audio clock, seeking, controls, Sources, replay, reduced motion and
caption contrast. The Canvas pass explicitly disables WebGL 2.

For a new print use FFmpeg, Chrome and the local 48 kHz master WAV.
On a fresh checkout, first download the sample libraries and perform
the score. A sound effects edit can reuse the music with `--cache-music`.
Rebuild the player after changing either sound or picture.
`riemann-mix.py` also replaces `public/riemann/score.m4a`, the finished sound,
with an [earlier mix](../../docs/releases.md#the-finished-sound).
`git restore public/riemann/score.m4a` brings it back.

```sh
python3 tools/july-samples.py
python3 tools/riemann-samples.py
uv run --python 3.10 tools/riemann-mix.py
uv run --python 3.10 tests/riemann-sound.py
npm run riemann
uv run --python 3.10 --with playwright==1.66.0 python tools/overture-render.py --riemann --threads 5
uv run --python 3.10 --with playwright==1.66.0 python tools/overture-render.py --riemann --portrait --threads 5
uv run --python 3.10 tests/riemann-prints.py
```

Keep the two compositions separate. The portrait camera, labels and
line breaks are laid out again at capture time. Each print contains
9,960 native frames at 60 fps. The print check decodes both films,
checks the cut points and the blackout, and compares the AAC packets
with the player. It also checks the movement in the glass against
all 224 frames of the interview. Each original frame should last two
or three frames at 60 fps. The films, player and stems are local build
products.

The [image receipts](usage.json) cover the seven studies and the 25
picture layers listed in [layers.json](layers.json). The observatory
also uses October’s vault. Two Seedance 2.6 motion studies informed
the opening of the shutters and the swallows’ flight. The [scene](../../src/riemann/feature.ts) renders the animation. The
interview plays from the original frames on the score’s clock.
