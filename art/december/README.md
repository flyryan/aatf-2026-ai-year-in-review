# December · Through the 21st

The cut through December 21 runs **4:56**. [Each shot](cues.json) starts on a bar at 150 BPM in 4/4. The archive and player link to these downbeats. The editorial outline rounds each boundary to a second. The film and scene guide keep the exact time. The six backgrounds in [paintings.json](paintings.json) came from Nano Banana 3 via Higgsfield. Run `node tools/december-art.mjs` with the approved WebP masters in `working/december/art` to repack them. [The glass torus](../../tools/december-torus.py) for the Birch and Swinnerton-Dyer scene is ray traced from the curve y² + y = x³ − x. The Waymo I-PACE and its wheel are painted cels from GPT Image, with prompts in [art/briefs](../briefs).

## Claude’s film

Claude Opus 5.6 made *Fourteen Lines* in the gap between its own introduction and Anthropic’s pretraining restrictions. It runs 35 bars, 56 seconds, from **3:31.2** to **4:27.2**. Its picture is in [src/opus](../../src/opus), its data in [art/opus](../opus) and its tools in [tools/opus](../../tools/opus). See [the original brief](claude-brief.md) for the assignment and [the December editor’s handoff](../../docs/december-handoff.md) for the scene map and checks.

The photo of the agents’ wedding folds into an airplane as Claude 5.6 is introduced. The plane flies clear of its headline and the film starts on a cut. At the other end the station folds up around the film’s paper train out of its own painting, and a painted cover stretches back over the engine while it moves. The film plays on over the cut for 0.62 seconds, until the two pictures are the same, and clears in the last 0.2. [berth.ts](../../src/opus/berth.ts) holds the shared geometry, [arrival.ts](../../src/opus/arrival.ts) the folding and [platform.ts](../../src/december/platform.ts) what the film borrows from the station. [guest.ts](../../src/december/guest.ts) builds the film six seconds ahead, once its art and typefaces have loaded, and frees its graphics memory a second after it ends. The film keeps its own clock from zero. The chapter draws no headline or shade over it.

Its descriptions come from [cues.ts](../../src/opus/cues.ts), its sound captions from [sounds.ts](../../src/opus/sounds.ts). Sources lists the writers in `art/opus/lines.json`. A note in `art/opus/making.txt` appears above them, with a blank line between paragraphs. A recording credit in `art/opus/credit.txt` appears below them, and goes into the soundtrack and the prints. Run `node tools/january-reader.mjs --december` after changing any of the three.

Two tools draw it without playing the chapter. Times are seconds in the film, or beats with `--beats`.

```sh
node tools/opus/frames.mjs stills.jpg --beats 20 61 99.4
node tools/opus/motion.mjs film.mp4 --size 1280x720
```

Skunky’s three new poses came from Nano Banana 3, with the approved artwork as the reference. The prompts are in `art/briefs/opus-*.json`. [blink.mjs](../../tools/opus/blink.mjs) cuts his closed eyes from a second drawing of each pose, so nothing else on him changes.

## After December 21

Follow GPT-Ada’s expanding universe into the remaining dates. Check each new story against AI News Daily. Leave the closing sequence on its own clock.

## Screening and listening

Use `node tools/review.mjs --check-preview` to build and exercise the full film at `working/december/film/AATF-2026-Film.html`. Use the December button to skip the earlier chapters. From Sources or the end of the film, choose **How Astra scored its film** and select a passage in **The City That Answered**. Switch between the music, effects and full mix at the same point. The hosted edition requests the two lossless solo tracks when the listener opens the room.

The chapter alone starts at 26:12 on the full film’s clock, including the 32-second rewind. The landscape and portrait [review copies](../../tools/scene-guide/README.md#december) both start at zero. The chapter list and sound captions follow those copies.

## Rebuilding the sound

First print [Astra’s stereo master](../astra/README.md) and the November mix. The December mixer reads `working/december/astra/audio/Concert.wav`, `working/november/review.wav` and `working/november/audio/December-Pickup.wav`. It shares the players and hall from Astra. The [recording list](foley/README.md) covers the additional effects.

```sh
uv run --python 3.10 tools/december-audio/score.py
uv run --python 3.10 tools/december-audio/places.py
uv run --python 3.10 tools/december-audio/mix.py
```

[Wake](Wake.abc) runs at 150 BPM. Bars added to the longer scenes read the desk parts named in `score.py`. The third turn of the music box adds a drum machine and saws from `synth.py`. The band and the effects play December straight through, as if Claude’s film weren’t there. The mixer keeps that run in `working/december/audio/Run.wav`. [guest.py](../../tools/december-audio/guest.py) then opens it on the downbeat at 3:31.2 and moves the rest later by 2,688,000 samples. The mixer preserves all 2,764,800 stereo samples of the Astra insert in `working/december/audio/December.wav`. The web player uses the AAC mix in `public/december/review.m4a`. Keep the four spare bars in `working/december/audio/Next.wav` for the next dates.

To change only Claude’s sound, print a new `working/opus/audio/Sonnet.wav` and run one command:

```sh
npm run december:sound
```

It takes under a minute and replaces `public/december/review.m4a`. The film has to be 48 kHz stereo and exactly 2,688,000 samples long. `Handles.wav` beside it is optional. It holds the same mix with 1.6 seconds before and 3.2 seconds after, which ring over the neighboring shots. Add `-- --proof some/folder` to print everything there and leave the film alone. `uv run --python 3.10 tests/december-splice.py` checks the join without any masters.
