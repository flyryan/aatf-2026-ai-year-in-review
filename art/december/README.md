# December · Through the 21st

The cut through December 21 runs **4:00**. [Each shot](cues.json) starts on a bar at 150 BPM in 4/4. The archive and player link to these downbeats. The editorial outline rounds each boundary to a second. The film and scene guide keep the exact time. The six backgrounds in [paintings.json](paintings.json) came from Nano Banana 3 via Higgsfield. Run `node tools/december-art.mjs` with the approved WebP masters in `working/december/art` to repack them. [The glass torus](../../tools/december-torus.py) for the Birch and Swinnerton-Dyer scene is ray traced from the curve y² + y = x³ − x. The Waymo I-PACE and its wheel are painted cels from GPT Image, with prompts in [art/briefs](../briefs).

## Claude’s film

See [Claude’s creative brief](claude-brief.md) for the guest assignment and [the December editor’s handoff](../../docs/december-handoff.md) for the scene map, existing dissolve, media paths and integration checks.

The photo of the agents’ wedding folds into an airplane as Claude 5.6 is introduced. **3:31.2** is the splice. The present print continues straight into Anthropic’s pretraining restrictions. The [clock](../../src/december/timing.ts) allows a guest film of up to 60 seconds here. The restriction and pilot belong to the chapter, so the guest can use its whole minute for its own idea.

Keep the guest independent of the chapter clock. Start at local zero. Supply a deterministic scene for landscape and portrait, its stereo 48 kHz soundtrack with any overlap handles marked, and a cue list with descriptions. The master runs at 60 fps. A 36-bar handoff at 57.6 seconds lines up with the orchestra if useful. Keep any credit clear of the controls. Return the final duration so the music, accessible cues, Sources links and chapter end can be offset together.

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

[Wake](Wake.abc) runs at 150 BPM. Bars added to the longer scenes read the desk parts named in `score.py`. The third turn of the music box adds a drum machine and saws from `synth.py`. The mixer preserves all 2,764,800 stereo samples of the Astra insert in `working/december/audio/December.wav`. The web player uses the AAC mix in `public/december/review.m4a`. Keep the four spare bars in `working/december/audio/Next.wav` for the next dates.
