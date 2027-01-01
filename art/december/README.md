# December · Through the 30th

The cut through December 30 runs **6:32.0**. [Each shot](cues.json) starts on a bar at 150 BPM in 4/4. The archive and player link to these downbeats. The editorial outline rounds each boundary to a second. The film and scene guide keep the exact time. The six backgrounds in [paintings.json](paintings.json) came from Nano Banana 3 via Higgsfield. Run `node tools/december-art.mjs` with the approved WebP masters in `working/december/art` to repack them. [The glass torus](../../tools/december-torus.py) for the Birch and Swinnerton-Dyer scene is ray traced from the curve y² + y = x³ − x. The Waymo I-PACE and its wheel are painted cels from GPT Image, with prompts in [art/briefs](../briefs).

## Claude’s film

Claude Opus 5.6 made *Fourteen Lines* in the gap between its own introduction and Anthropic’s pretraining restrictions. It runs 35 bars, 56 seconds, after one bar in which the page can be read. The shot goes from **3:40.8** to **4:38.4**. Its picture is in [src/opus](../../src/opus), its data in [art/opus](../opus) and its tools in [tools/opus](../../tools/opus). See [the original brief](claude-brief.md) for the assignment. [guide.json](guide.json) describes every shot of the chapter and [cues.json](cues.json) says when it starts.

The photo of the agents’ wedding folds into an airplane as Claude 5.6 is introduced. The plane flies clear of its headline and the film starts on a cut. At the other end the station folds up around the film’s paper train out of its own painting, and a painted cover stretches back over the engine while it moves. The film plays on over the cut for 0.62 seconds, until the two pictures are the same, and clears in the last 0.2. [berth.ts](../../src/opus/berth.ts) holds the shared geometry, [arrival.ts](../../src/opus/arrival.ts) the folding and [platform.ts](../../src/december/platform.ts) what the film borrows from the station. [guest.ts](../../src/december/guest.ts) builds the film six seconds ahead, once its art and typefaces have loaded, and frees its graphics memory a second after it ends. The film keeps its own clock, with zero on the poem’s first beat and the bar before it from -1.6. The chapter draws no headline or shade over it.

Its descriptions come from [cues.ts](../../src/opus/cues.ts), its sound captions from [sounds.ts](../../src/opus/sounds.ts). Sources lists the writers in `art/opus/lines.json`. A note in `art/opus/making.txt` appears above them, with a blank line between paragraphs. A recording credit in `art/opus/credit.txt` appears below them, and goes into the soundtrack and the prints. Run `node tools/january-reader.mjs --december` after changing any of the three.

If the film’s length ever changes, keep it a whole number of bars. Then update the later starts in [cues.json](cues.json), the outline and the exact lengths asserted in [guest.py](../../tools/december-audio/guest.py) and the tests. `tests/december.mjs`, `tests/december-stock.mjs` and `tests/december-guest.mjs` cover a frame either side of both cuts, and `tests/opus-berth.mjs` says whether the film and the station still meet.

Two tools draw it without playing the chapter. Times are seconds in the film, or beats with `--beats`.

```sh
node tools/opus/frames.mjs stills.jpg --beats 20 61 99.4
node tools/opus/motion.mjs film.mp4 --size 1280x720
```

Skunky’s three new poses came from Nano Banana 3, with the approved artwork as the reference. The prompts are in `art/briefs/opus-*.json`. [blink.mjs](../../tools/opus/blink.mjs) cuts his closed eyes from a second drawing of each pose, so nothing else on him changes. For the growing tree he has two more heads, one looking down and one level, from the same model and the same reference. [heads.py](../../tools/opus/heads.py) cuts them out and puts them on one body, so his head can follow the tip.

## The last three stories

They follow GPT-Ada’s expanding universe from 5:07.2 to 5:45.6, 24 bars in one movement. The galaxies become the lamps of the House’s voting board. Its last light goes on as the lamp of a crate, and that is the first of the hundred lights in METR’s street.

- [vote.ts](../../src/december/vote.ts), four bars. The House voted 331 to 0. [rollcall.ts](../../src/december/rollcall.ts) says which of the 432 lamps lights when, without a canvas: 331 turn green and 101 stay dark, for the members who didn’t vote. Which ones is chance and stands for nobody.
- [metr.ts](../../src/december/metr.ts), seven bars. METR staged 861 breakouts by Anthropic’s AI agents.
- [thousands.ts](../../src/december/thousands.ts), seven bars. The five terminals of the first minute, then a city that needs no cursor. A headline can hand over to a second one, and that to a third. Each `follow` in [captions.json](captions.json) may hold another, and `still` names the picture that stands for a headline without motion.
- [slowdown.ts](../../src/december/slowdown.ts), thirty-five bars in one shot. September’s throttle comes back for Altman’s two headlines. Then the train rolls on: from 9.6 seconds under an arcade with the glass donut for the full Birch and Swinnerton-Dyer conjecture ([arches.ts](../../src/december/arches.ts)), from 17.6 seconds past a gate with December 5’s lock for Gemini’s safeguards, and from 24 seconds below a glass case with November’s four Gemini tiles, for the code that was copied from two of them ([vitrine.ts](../../src/december/vitrine.ts)). At 32.4 seconds a handwritten page blows against the window, and 14 bars follow about the Lean files for part of the Langlands program ([strait.ts](../../src/december/strait.ts), with the letter in [letter.ts](../../src/december/letter.ts), the measures of the bridge and the one camera for all of it in [bridge.ts](../../src/december/bridge.ts), and the person who walks away along it in [walker.ts](../../src/december/walker.ts): six painted parts, seen from behind, joined and moved by code after a Seedance motion study). `insert` in slowdown.ts says where they come in and how long they last. What stood there before comes 22.4 seconds later. [lineside.ts](../../src/december/lineside.ts) says where the others stand along the line. The last picture is the same as on December 23, and the landing keeps it running on Skunky’s monitor for a moment. A cut without the ending stops here.

Art for one of them, and for `oversight`, goes into a folder of its own under `public/december`, as WebP and AVIF, with its name in `late` in [media.ts](../../src/december/media.ts). Check each further story against AI News Daily. It would go into the `late` slot, after December 30.

## Screening and listening

Use `node tools/review.mjs --check-preview` to build and exercise the full film at `working/december/film/AATF-2026-Film.html`. Use the December button to skip the earlier chapters. From Sources or the end of the film, choose **How Astra scored its film** and select a passage in **The City That Answered**. Switch between the music, effects and full mix at the same point. The hosted edition requests the two lossless solo tracks when the listener opens the room.

The chapter alone starts at 26:12 on the full film’s clock, including the 32-second rewind. The landscape and portrait [review copies](../../tools/scene-guide/README.md#december) both start at zero. The chapter list and sound captions follow those copies.

## Rebuilding the sound

First print [Astra’s stereo master](../astra/README.md) and the November mix. The December mixer reads `working/december/astra/audio/Concert.wav`, `working/november/review.wav` and `working/november/audio/December-Pickup.wav`. It shares the players and hall from Astra. It needs FFmpeg 9.0, because the web soundtrack keeps November’s AAC packets and 9.1 encodes differently. [mix.py](../../tools/december-audio/mix.py) stops with any other version. The [recording list](foley/README.md) covers the additional effects. The last command replaces `public/december/review.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/december/review.m4a` brings it back.

```sh
uv run --python 3.10 tools/december-audio/score.py
uv run --python 3.10 tools/december-audio/arrive.py
uv run --python 3.10 tools/december-audio/places.py
uv run --python 3.10 tools/december-audio/onward.py
uv run --python 3.10 tools/december-audio/late.py
uv run --python 3.10 tools/december-audio/between.py
uv run --python 3.10 tools/december-audio/ride.py
uv run --python 3.10 tools/december-audio/mix.py
```

[Wake](Wake.abc) runs at 150 BPM. Its tune enters at `orbit`. Until then November’s orchestra plays on over the cut, joined desk by desk by [these players](../../tools/december-audio/arrive.py). Bars added to the longer scenes read the desk parts named in `score.py`. The third turn of the music box adds a drum machine and saws from `synth.py`. The machine only knows the first half of its tune. `Answer` in `score.py` plays the second half under the first bars of the towers and brings it home on D, and the desks written there rest for those four bars. The band and the effects play December straight through, as if Claude’s film weren’t there. The mixer keeps that run in `working/december/audio/Run.wav`. [guest.py](../../tools/december-audio/guest.py) then opens it on the downbeat at 3:31.2 and moves the rest later by 2,764,800 samples, which is the film and one bar before it. The mixer preserves all 2,764,800 stereo samples of the Astra insert in `working/december/audio/December.wav`. The web player uses the AAC mix in `public/december/review.m4a`. The mixer also saves `working/december/audio/Next.wav`. It starts two seconds before the cut and runs 9.6 seconds past it. [The ending](../../tools/ending/audio/join.py) picks up the train there.

[Onward](Onward.abc) takes over from Wake at the barrier and carries the last 20 bars. `onward.py` prints the music, `late.py` the sounds. [last.mjs](../../tools/december-audio/last.mjs) reads every contact, light and rail joint from the scenes themselves, so print `late.py` and the mix again after moving one of them. The five notes of the film’s first minute return in B minor on the steps, in D at the five terminals, then in the whole orchestra. The train takes the same steps down and leaves out the last D. The first note of the ending supplies it. `late.py` also prints `Clack.wav`, the dry sound of the last rail joint. Add `--print some/folder` to try either one without touching the film.

Nineteen bars came later. [Between](Between.abc) is the music of `locks` and `vote`, and `between.py` prints it with their effects. [Ride](Ride.abc) keeps the train rolling for nine more bars and belongs to `ride.py`. The mixer finishes the old print first, then lets these passages in on a bar line. What rang before the cut rings out over the new bars. From 2.6 seconds after each join every sample is the old one, only later. `mix.py --tracks some/folder` also writes music, effects and what rings over as separate 24-bit files. To put the passages into a finished web soundtrack without encoding the rest again, run `tools/december-audio/stitch.py old.m4a new.m4a`. It takes December’s file or either file of the ending and copies every other AAC packet.

To change only Claude’s sound, print a new `working/opus/audio/Sonnet.wav` and run one command:

```sh
npm run december:sound
```

It takes under a minute and replaces `public/december/review.m4a`. The film has to be 48 kHz stereo and exactly 2,688,000 samples long. `Handles.wav` beside it is optional. It holds the same mix with 1.6 seconds before and 3.2 seconds after, which ring over the neighboring shots. `Arrival.wav` has to be there too. It is the sound of the bar before the poem and the plane’s landing. Print it with `uv run --python 3.10 tools/opus/arrival.py` after changing `cue` in `src/opus/opening.ts` or any of the poem’s effects before its first word. Add `-- --proof some/folder` to print everything there and leave the film alone. `uv run --python 3.10 tests/december-splice.py` checks the join without any masters.
