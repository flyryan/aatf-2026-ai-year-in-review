# October sound effects

[The effects track](../../../tools/october-foley.py) follows the [28 picture cues](../cues.json). Each shot has its own random seed. The following sounds are performed from the pieces of recorded sound and synthesized tones in the track.

| Local time | Action |
| --- | --- |
| 0:00–0:12 | Ignition, acceleration through the clouds, the panel motor, glass closing around the firefly and a page diving past the camera |
| 0:12–0:35 | Three folders falling on wood, 722 overlapping page fragments, two curtains of sound converging on the line and three falling notes as papers withdraw |
| 0:35–1:03 | Wind and waves under two forecasts, a star field, tumbling spines, three book prices, 49 two-stroke pencil marks and a final tap |
| 1:03–1:44 | The form lands in spam. The screen reader speaks. The printer reverses direction at each pass. A pen, a review click, many merges, two throws, a board strike, the drop and three phone alerts follow. |
| 1:44–2:26 | A quiet room under the paraphrase, paper, a clock sweep, two groups of recruits, four backward dial stops and two results inside a case file |
| 2:26–2:53 | The filing unrolls, two brass columns rise, 1,024 lights yield to a chime and 32 replies, and pages zip towards the shelves |
| 2:53–3:15 | Windmill sails, snow, five footsteps, the fox’s reaction, a real coin ringing faster as it falls flat, columns aligning and two stars |
| 3:15–3:33 | Fifty fragments of rubbing fibre rise on one bass note, leaving room for the quotation. A book opens, the fabric goes by again and the receiver answers three times. |

The recordings come from the [July](../../july/foley/README.md) and [September](../../september/foley/README.md) CC0 libraries. Those lists credit each recordist and link to the source. The coin is DavidGreck’s recording. The paper and fibre come from moose13088 and SecureSubset. Both voice excerpts here are original 48 kHz mono FLACs produced locally for the illustrated scenes.

| Recording | Entry | Production |
| --- | --- | --- |
| `ready.flac` | 1:10.15 | “Ready to print.” [eSpeak NG](https://github.com/espeak-ng/espeak-ng), American English, 123 words per minute. This is the printer’s screen reader. |
| `fox.flac` | 2:57.10 | “My paws are freezing!” [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), `af_heart` at 0.92 speed. A variable playback curve lifts the two stressed vowels. This is dialogue for the illustrated fox. |

## Check the effects

The committed FLACs are sufficient for the mix. Run `uv run tests/october-foley.py` to perform the effects independently of the orchestra and check the timing against the recorded lines.

## Optional voice renders

`uv run tools/october-reader.py` recreates the printer prompt. To recreate the fox’s line, place `kokoro-v1.0.fp16.onnx` and `voices-v1.0.bin` from [Kokoro ONNX v1.0](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) in `working/october/audio/`. Run `uv run tools/october-fox.py`. The script checks both files before generating the line. Neither voice tool uses the sound device.
