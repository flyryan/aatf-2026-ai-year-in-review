# October sound effects

[The effects track](../../../tools/october-foley.py) follows the [28 picture cues](../cues.json). Each shot has its own random seed. The following sounds are performed from the pieces of recorded sound and synthesized tones in the track.

| Local time | Action |
| --- | --- |
| 0:00–0:12 | Ignition, acceleration through the clouds, the panel motor, glass closing around the firefly and a page diving past the camera |
| 0:12–0:30 | Three folders fall on wood. Three leaves lift from 003. The stacks release 719 more. A glint on each page sweeps across the count at 0:17.8, followed by two glass edges sliding inward. |
| 0:30–0:40 | In the observatory window, Terence Tao speaks. Begin with the room tone before “I mean” and leave a pause after his question. |
| 0:40–0:45 | Three soft stamps travel from right to left. Each page flutters along its own arc and taps the tray. The cover settles over the last page. |
| 0:45–1:13 | Wind and waves under two forecasts, a star field, tumbling spines, three book prices, 49 two-stroke pencil marks and a final tap |
| 1:13–1:54 | The form lands in spam. The screen reader speaks. The printer reverses direction at each pass. A pen, a review click, many merges, two throws, a board strike, the drop and three phone alerts follow. |
| 1:54–2:26 | A patient turns a page, then a clock sweeps around. Two groups of recruits follow, with four backward dial stops and two results inside a case file. |
| 2:26–2:44 | The filing unrolls, two brass columns rise and 1,024 lights give way to a chime and 32 replies. |
| 2:44–2:53 | A leather binding slides off the shelf and turns. Light spreads along threads before the room answers on the downbeat at 2:48.2. A single turning page brings in the wind. |
| 2:53–3:15 | Windmill sails, snow, five footsteps, the fox’s reaction, a real coin ringing faster as it falls flat, columns aligning and two stars |
| 3:15–3:33 | The first ribbon falls and a quieter echo reaches the other 49 spines. Each rustle follows the speed, position and twist of its ribbon. The room falls still for the quote. The same volume lands on the desk. Its cover opens and four pages turn. The receiver answers three times. |

Most effects samples come from the [July](../../july/foley/README.md) and [September](../../september/foley/README.md) CC0 libraries. Those lists credit each recordist and link to the source. The coin is DavidGreck’s recording. The paper and fibre come from moose13088 and SecureSubset. The illustrated voices were made locally. The documentary recording comes from Numberphile. The six recordings below are 48 kHz mono FLACs.

| Recording | Entry | Production |
| --- | --- | --- |
| `numberphile.flac` | 0:30.24 | [Terence Tao on Numberphile](https://www.youtube.com/watch?v=bAnwMdfcMVw&t=1045s), October 15, 2026, 17:25.68–17:34.64. His voice and room tone are from the same take as the picture. |
| `ready.flac` | 1:20.15 | “Ready to print.” [eSpeak NG](https://github.com/espeak-ng/espeak-ng), American English, 123 words per minute. This is the printer’s screen reader. |
| `fox.flac` | 2:57.10 | “My paws are freezing!” [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), `af_heart` at 0.92 speed. A variable playback curve lifts the two stressed vowels. This is dialogue for the illustrated fox. |
| `book.flac` | 2:43.89 | [take book2.ogg by Kneeling](https://freesound.org/people/Kneeling/sounds/643867/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 0–2.605 seconds of the [high quality MP3](https://cdn.freesound.org/previews/643/643867_7811934-hq.mp3). The same drag plays again at 3:22.34. A soft tap marks the cover touching the desk. |
| `ribbon.flac` | 3:14.95 | [Cloth - Ribbon rustle by Vrymaa](https://freesound.org/people/Vrymaa/sounds/734619/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 10.480–13.416 seconds of the [high quality MP3](https://cdn.freesound.org/previews/734/734619_13973196-hq.mp3). Each pull uses one of five rustles, timed to peak as the ribbon moves fastest. |
| `desk.flac` | 3:23.47 | [Book dropped on table by Valerie-Vivegnis](https://freesound.org/people/Valerie-Vivegnis/sounds/836521/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)), 1.195–1.881 seconds of the [high quality MP3](https://cdn.freesound.org/previews/836/836521_15375955-hq.mp3). The heavy leather book lands on wood just before the leaves turn. |

## Interview source

The [cut list](../numberphile.json) sets the in-point, frame count and position in the scene. To recreate the excerpt from a local 1080p25 copy of the original video, run `node tools/october-interview.mjs /path/to/interview.mp4`. For a partial copy, append its starting time in seconds. The converter keeps the full height in a fixed square crop, writes 224 silent frames for the player, saves a poster for reduced motion and sends the matching voice to the master. Keep both the name and the dated Numberphile credit on screen.

## Check the effects

[The cue export](../../../tools/october-cues.mjs) uses Node with TypeScript support to read exact positions and times from the player. Each glint, ripple and ribbon follows its own mark. All the required location recordings are in the repository. Run `uv run tests/october-foley.py` to perform the effects independently of the orchestra and check the timing against the recorded lines.

## Optional voice renders

`uv run tools/october-reader.py` recreates the printer prompt. To recreate the fox’s line, place `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin` from [Kokoro ONNX v1.0](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) in `working/october/audio/`. Run `uv run tools/october-fox.py`. The script checks both files before generating the line. Neither voice tool uses the sound device.
