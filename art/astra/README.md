# The City That Answered

December 11, story [#08](../../research/checks/december-selection.md). Skunky plays five notes on a glass. A city inside the water plays them back.

## Versions

None of these files is in Git. The commands under [Rebuilding](#rebuilding) make them.

| Local file | Runtime | Use |
| --- | --- | --- |
| `AATF-2026-Astra-Loop.mp4` | 0:59.2 | Standalone screening. The last bar carries the first image of Skunky back into the frame. |
| `AATF-2026-Astra-4K-Loop.mp4` | 0:59.2 | Native 3840 × 2160 screening copy at 60 fps. |
| `AATF-2026-Astra-Portrait-Loop.mp4` | 0:59.2 | The same performance with a second camera for a vertical screen. |
| `AATF-2026-Astra.mp4` and `AATF-2026-Astra-Portrait.mp4` | 0:57.6 | December insert. The projector keeps moving. |
| `AATF-2026-Astra.html` | 0:57.6 | Offline player. Press C for sound captions. Sources has the recording credits. |
| `AATF-2026-Astra-Score.html` | 0:57.6 | Offline listening room. Select a passage, press L to repeat it and use 1, 2 or 3 for the full mix, orchestra or city. |

The standalone version has an extra four beats. For the December edit use the 36-bar insert and its [audio with handles](music.md). The credit begins at 0.54, reaches full brightness at 1.18, and leaves between 7.72 and 8.42 seconds. Leave the bottom of the picture free in that interval. The English sound captions in the MP4s are optional.

## Following the tune

| Time | Picture and sound |
| --- | --- |
| 0:00.0 | Three knocks on wood lead into D, E, F♯, A and high D on the glass. |
| 0:05.6 | The water plays the tune back. The last drop becomes a lens. |
| 0:09.6 | Descend into the winter streets. The bronze bells repeat the five notes an octave lower. Each clapper has its own contact frame. |
| 0:15.8 | The last arc of light touches the headlamp. The train plays 24 keys. Four puffs of steam cross three beats. |
| 0:24.0 | The light plucks the bridge. The spacing between the notes halves twice. The tempo stays at 150 BPM. |
| 0:32.0 | Break the surface. Five currents meet the whale’s nose at 35.2 seconds. |
| 0:42.4 | The five spires on the island sound the glass tune. |
| 0:44.8 | The whale answers two octaves below the glass at half speed. The violins move the other way. |
| 0:51.2 | Five drops return to the original rhythm. At 53.6 the last drop lands on Skunky’s nose. |
| 0:55.4 | One tap starts the projector. It reaches full speed after one beat. |
| 0:57.6 | The insert ends with the whale centred in the gate and a whale engraving entering from the side. The screening print rolls one more frame through the gate and comes to rest. |

## Joining December

* When #13 is built, match the headlamp to the lamp at Skunky’s desk. Keep the road sound under the first few frames.
* Use [Astra.load](../../src/astra/feature.ts) with the chapter’s canvas. Pass local seconds to `frameAt` and call `resize` when the viewport changes. Schedule `prepare` before playback, and `dispose` when the scene leaves memory. The WebGL camera uses the same clock as the painted desk. The contact prints cover reduced motion and a lost or missing WebGL context.
* Use `working/december/astra/audio/Concert.wav` with its first 1.6 seconds under #13. The first frame of #08 is at sample 76,800 and the first frame of #20 at sample 2,841,600, both at 48 kHz. Continue the last two bars into the scanner. Carry the B minor seventh into G major ninth.
* At #20 keep [the transport](../../src/astra/roller.ts) moving. Every 0.4 seconds the stock advances one image, eight perforations. The next image is [Scammon’s plate VII](film.md). Use it to turn the projector into a microfilm reader before introducing the historian’s own material.
* Preserve the [recording credit](credit.txt) and the links in [Sources](../../astra.html). The score viewer and its isolated tracks belong to the review copy. They add no weight to the published player.

## Rebuilding

Use the project Node installation, Chrome, FFmpeg and the npm dependencies. The committed pictures, geometry and AAC mix are sufficient for the offline film. The [Blender model](whale.md) and [studio mix](music.md) have separate build notes. The studio mix supplies both loop prints and the listening room.

```sh
npm run astra
node tools/astra/check.mjs
node tools/astra/check-stills.mjs
node tools/astra/check-optics.mjs AATF-2026-Astra.html
node tools/astra/exposures.mjs --check
```

After changing the art, run `node tools/astra/exposures.mjs` to photograph the 3D scenes for the filmstrip, then rebuild the player. The camera reloads those prints before photographing the reduced-motion ending. Add `--webkit` to the player and listening room tests with Playwright WebKit installed. For the studio editions, follow the recording steps in [music.md](music.md) and then run the following commands.

```sh
uv run --python 3.10 tools/astra/parts.py
npm run astra:score
node tools/astra/check-score.mjs
node tools/astra/render.mjs --offline
node tools/astra/render.mjs --offline --portrait
node tools/astra/render.mjs --offline --loop
node tools/astra/render.mjs --offline --portrait --loop
node tools/astra/render.mjs --offline --uhd --loop
node tools/astra/check-picture.mjs AATF-2026-Astra*.mp4
uv run --python 3.10 tools/astra/check_mix.py AATF-2026-Astra*.mp4
```

Each MP4 print integrates subframes around the contact times at 60 fps. Use `--proof` for a quick 720p30 copy in the working directory. The [cue sheet](pulse.json), [score](City.abc) and [whale recordings](voice.md) explain how the physical attacks and musical pitches line up.
