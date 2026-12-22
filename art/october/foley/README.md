# October sound effects

[The effects track](../../../tools/october-foley.py) follows the [30 picture cues](../cues.json). Each shot has its own random seed. The following sounds are performed from the pieces of recorded sound and synthesized tones in the track.

| Local time | Action |
| --- | --- |
| 0:00–0:13 | Ignition gives way to the panel motor. A rising tone follows the light across the board. Four quieter glints mark the four sides of the TPU. |
| 0:13–0:20 | Wings beat inside the glass. The sound recedes as the insect turns toward the back wall. Three glints follow the reflected window. |
| 0:20–0:29 | Ten lights leave the report. They move across the stereo field toward the skylight. Brass shutters open overhead. |
| 0:29–0:45 | Three pages arrive, then 719 more break over the camera. Each sheet contributes a rustle on its nearest pass. A brief hush separates the crest from the glints sweeping across 722 at 0:39. |
| 0:45–1:05 | The clock speeds up, completes three turns and pivots over. Enamel tiles settle across its face. A compass scrapes an arc until both points meet teal tiles. |
| 1:05–1:38 | Three papers rise from the stack. The bell fades into the moonrise. A low impact at the eclipse opens the observatory. Four bowed notes follow the lamp past 2, 3, 5 and 7. Two panes of glass slide toward the line and stop short. |
| 1:38–1:47 | A pen crosses out +1. The stamp lands in the middle, then at left and right. Three papers fly into the red folder and its cover closes. |
| 1:47–2:05 | Rain moves across the forecast. The light on the star map fills a gap in the Milky Way. |
| 2:05–2:23 | Eight rows meet the shelf. The paper roll advances three times. A pencil draws 49 ticks, crosses the last box and circles the result. |
| 2:23–2:43 | A false tip, a printer and an open letter. Only the last three signatures are written on camera. The sound follows five strokes of the pen and stops each time the nib leaves the sheet. |
| 2:43–3:14 | Two streams of requests converge on a chord. The last bag strikes the deck at 2:55.30, skids on its cloth seam and drops through at 2:55.65. The paper summary and hiring scenes bring us back to the desk. |
| 3:14–3:54 | The left calendar flips back four days. Each leaf catches on the hinge and settles against the base. Case notes, legal filings and text on a letter lead back to the library. |
| 3:54–4:17 | A red volume leaves the shelf. At 3:58.2 a wave moves across the bindings. One silk ribbon falls, then 49 more. Each rustle follows its ribbon’s speed, position and twist. The room falls still for the quote. The same book lands on the desk and four pages turn. |
| 4:17–4:43 | Windmill sails, snow, five footsteps and the fox’s reply. A coin flips six times before it hits the table. The needle moves past 50% to 86%. Two stars light the sky. |
| 4:43–4:59 | The dish sends a prompt. At 4:49.4, 4:51 and 4:52.6 signals reach the dish. A note sounds at each arrival and a shimmer follows each line of the poem. |

Most effects samples come from the [July](../../july/foley/README.md) and [September](../../september/foley/README.md) CC0 libraries. Those lists credit each recordist and link to the source. The coin is DavidGreck’s recording. The paper and fibre come from moose13088 and SecureSubset. The illustrated voices were made locally. The seven recordings below are 48 kHz mono FLACs.

| Recording | Entry | Production |
| --- | --- | --- |
| `ready.flac` | 2:30.15 | “Ready to print.” [eSpeak NG](https://github.com/espeak-ng/espeak-ng), American English, 123 words per minute. This is the printer’s screen reader. |
| `fox.flac` | 4:21.10 | “My paws are freezing!” [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), `af_heart` at 0.92 speed. A variable playback curve lifts the two stressed vowels. This is dialogue for the illustrated fox. |
| `twill.flac` | 2:55.30 | [Fabric Flapping by IENBA](https://freesound.org/people/IENBA/sounds/701647/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 0.125–2.285 seconds of the [high quality MP3](https://cdn.freesound.org/previews/701/701647_9616576-hq.mp3). A fold and a short drag play over the grain settling in the bag. |
| `flap.flac` | 3:16.30 | [Split Flap Display by ngruber](https://freesound.org/people/ngruber/sounds/261244/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 10.190–11.006 seconds of the [high quality MP3](https://cdn.freesound.org/previews/261/261244_2736862-hq.mp3). Four leaves mark the turns at 3:16.30, 3:16.95, 3:17.60 and 3:18.25. |
| `book.flac` | 3:53.89 | [take book2.ogg by Kneeling](https://freesound.org/people/Kneeling/sounds/643867/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 0–2.605 seconds of the [high quality MP3](https://cdn.freesound.org/previews/643/643867_7811934-hq.mp3). The same drag plays again at 4:12.70. A soft tap marks the cover touching the desk. |
| `ribbon.flac` | 4:07.35 | [Cloth - Ribbon rustle by Vrymaa](https://freesound.org/people/Vrymaa/sounds/734619/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 10.480–13.416 seconds of the [high quality MP3](https://cdn.freesound.org/previews/734/734619_13973196-hq.mp3). Each pull uses one of five rustles, timed to peak as the ribbon moves fastest. |
| `desk.flac` | 4:13.72 | [Book dropped on table by Valerie-Vivegnis](https://freesound.org/people/Valerie-Vivegnis/sounds/836521/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 1.195–1.881 seconds of the [high quality MP3](https://cdn.freesound.org/previews/836/836521_15375955-hq.mp3). The heavy leather book lands on wood just before the leaves turn. |

## Check the effects

[The cue export](../../../tools/october-cues.mjs) uses Node with TypeScript support to read exact positions and times from the player. Each glint, ripple and ribbon follows its own mark. All the required location recordings are in the repository. Run `uv run tests/october-foley.py` to perform the effects independently of the orchestra and check the timing against the recorded lines.

## Optional voice renders

`uv run tools/october-reader.py` recreates the printer prompt. To recreate the fox’s line, place `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin` from [Kokoro ONNX v1.0](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) in `working/october/audio/`. Run `uv run tools/october-fox.py`. The script checks both files before generating the line. Neither voice tool uses the sound device.
