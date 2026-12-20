# Riemann · November 19–21

A standalone 2:40 scene for the November chapter. All times here start at
the first frame on the river. The [edit](edit.json) gives the timing in
seconds. The [source list](../../riemann.html#notes) travels with the
viewer. Keep it and the [music credit](credit.txt) in the full cut.

## Where to join the scene

Carry the preceding story’s momentum into the reflections on the water.
The opening ten bars accelerate from roughly 138 to 169 beats per minute.
Let the room, music and light stop together at 0:16. There are two seconds
of black, then only the announcement, with room to read it. The fifth note
of the theme finally arrives as the footnote comes alight at 0:34.

Leave space after the certification. At 1:54, pinpoints of light form
“PROVED” around the rose window. Let the flight run without captions after Ken Ono’s reaction.
Skunky passes the light from his paw to the bow and the central spire
answers. The camera is still moving at 2:40. For the next shot, start
from that last frame and carry the E major pulse across the join.

The [score](../../tools/riemann-score.py) places the final downbeat
at 2:38.660. The beat is 427.5 ms long.
Bring the next cue in under the sustained E major chord on beat two
at 2:39.0875, before the standalone fade begins at 2:39.343. The next
downbeat falls 370 ms into the following shot.

The [listening guide](foley/README.md) covers individual sound cues.

## Editorial continuity

- The pub comes from Jack Thorne’s account. The coaster and the interior
  are illustrations. No one in the pub is identified by their likeness.
- Scott Armstrong shared the announcement. Levent Alpöge wrote it. The
  camera moves from the post to a sentence set in the original PDF’s
  letterforms. Over 3.5 seconds the paper comes apart in the wake of a
  soft shadow. Each letter turns white as its part of the page darkens.
  The name follows a second later. Only then does the camera approach
  the footnote. [The extraction script](../../tools/riemann-note.mjs)
  takes a local copy of the PDF and preserves its footnote marker.
- The dial holds the [Numberphile clip](numberphile.json) from
  0:50 to 0:58.96. Tao wondered whether people and AI might make further
  progress together in 2050. He left the date of a full proof open.
  The [dial](../../src/riemann/rewind.ts) counts down from 24 years to
  1 year, 12 months to 2 months, then 60 days to 36 days. The month
  handoff uses a 30-day month. The last reading measures the actual
  interval between the interview’s release and the announcement.
  The hand completes four turns at 1:05.30. The catch releases 36 sprays
  of sparks behind the dial. All 36 lights come on in two arcs that meet
  at the bottom of the dial.
- The blue shutters return from [October](../../src/october/shutters.ts).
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
`#t=16` for the blackout, `#t=49` for Tao, `#t=106` for the certification or `#t=137`
for the last flight.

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
9,600 native frames at 60 fps. The print check decodes both films,
checks the cut points and the blackout, and compares the AAC packets
with the player. It also checks the movement inside the dial against
all 224 frames of the interview. Each original frame should last two
or three frames at 60 fps. The films, player and stems are local build
products.

The [image receipts](usage.json) cover the seven studies and the 25
picture layers listed in [layers.json](layers.json). The observatory
also uses October’s vault. Two Seedance 2.6 motion studies informed
the opening of the shutters and the swallows’ flight. The [scene](../../src/riemann/feature.ts) renders the animation. The
interview plays from the original frames on the score’s clock.
