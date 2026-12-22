# June score and sound cues

June runs from 6:14 to 8:18 in the authoring cut and 6:46 to 8:50 with Previously. Electric piano picks up the D and A that linger over May’s closing book. The switchboard sets a pace of 144 beats per minute. The station bell repeats the five notes from the opening’s terminal windows, D, E, F♯, A and D. The same notes return as the chip lights up. The train’s wheels sound in pairs as each axle crosses a joint in the rails. Their timing follows the distance the engine travels. The bass and electric piano carry the music without a wire-brush backbeat.

Cue times below are seconds from June’s first frame. Add 374 for the authoring cut or 406 with Previously. The last column gives integrated loudness for each passage of the AAC.

| June | Scene | Cues | LUFS |
| --- | --- | --- | ---: |
| 0–9 | Claude finds the setting | The lever snaps at 4.90. Twenty-one relays click from left to right between 5.05 and 7.55. The camera turns toward the train at 8.40. | −17.6 |
| 9–19 | Fable 5 | Harp and bell sound at 10.909. The signal turns green at 12.273. The first exhaust stroke at 12.909 gives way to faster, shorter strokes as the train reaches full speed at 16.064. | −16.9 |
| 19–30 | Sony Ace | The board flips at 19.635–20.320 and 24.771–25.600. Paddle hits at 21.369 and 22.063 lead to table bounces at 21.708 and 22.410. Air passes over the roof at 28.815. | −16.6 |
| 30–40 | Anthropic suspends both models | The wheels rumble into view. The signal turns red at 31.400. Steel brakes squeal from 31.545 until the wheels stop at 34.364. The coupling knocks and the driver releases the steam. | −18.4 |
| 40–51 | First Proof | The two halves of the melody come into tune at 44.062 and 46.972. D, F♯ and A mark the reviewers at 48.487, 48.749 and 49.012. | −15.9 |
| 51–60 | Lab yields | Five drops rise in pitch from 53.178 to 54.510. Seven more follow from 55.941 to 57.660. A high D rings at 57.840. | −16.9 |
| 60–69 | Chromosome 22 | The left and right melodies meet on a piano note at 62.196. At 65.670 the piano answers an octave lower, joined by clarinet and strings. | −20.6 |
| 69–79 | Eight robots fit pins | The first pin strikes the rim at 71.12. Eight notes spread across the stereo field from 72.38 to 74.68. Pins seat on alternate sides every 0.306 s from 75.120 to 77.262. A bell sounds at 77.41. | −18.7 |
| 79–90 | Five Eyes warning and Patch the Planet | Five plucked notes follow the turning globe at 79.49, 80.15, 82.24, 83.06 and 83.42. Light follows 37 glass panels around the spiral from 84.48 to 87.84. The last panel seals in the centre. The music and reflections fade out by 90.00. | −19.7 |
| 90–102 | Garment workroom | The pedal starts 24 stitches at 91.80. The camera clicks at 95.06. The pedal releases at 97.80 and cloth slides across the table at 99.30. Rain enters at 101.06. The room has no music. | −25.4 |
| 102–104 | Rainy window | Strings enter around 102.38 as the camera clears the factory. A low piano note follows at 102.52. The desk lamp switches on at 103.34. | −23.6 |
| 104–113 | Jalapeño | The first trace lights at 106.25. Pulses spread from 108.50 to 111.50. The five station notes resolve at 112.25. Two synthesizer tones separate at 112.50 as the city becomes a pair of neural traces. | −17.6 |
| 113–124 | Meta recording | Four soft tones travel from the scanner to the monitor. Each reaches pitch as a word appears at 115.60, 116.59, 117.58 and 118.75. A rising line at 119.72 brings in the snow. The two traces meet on D at 122.00. | −17.2 |

July can enter at 496.70 s over the piano’s D and a sustained A, with E still sounding above them.

The [globe cues](../../tools/june-globe.mjs) project each capital and panel into the frame. The [effects](../../tools/june-globe.py) use [July’s recorded harp and effects](../july/music.md#rebuild-the-recording) and [September’s spring and beads](../september/foley/README.md). Listen for B, F♯, E, G and B as the five warnings travel. The glass reflections overlap from one panel to the next.

## Railway recordings

The four mono 48 kHz FLAC excerpts in `art/june/rail` come from three [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings. Only the finished stereo mix ships to the browser.

- [Craig Smith, G47-16-Steam Train In Stop](https://freesound.org/people/craigsmith/sounds/438765/) supplies `rolling` (51–62 s) and `steel` (63–71.74 s). The two brake sounds use different parts of the same stop.
- [cauby43, Steam train leaving the station](https://freesound.org/people/cauby43/sounds/473904/) supplies `exhaust` (4.2–6.38 s). Each burst follows the crank through the same speed curve the film uses.
- [Joseph Sardin, Steam locomotive, stop](https://bigsoundbank.com/steam-locomotive-stop-s3015.html) supplies `valve` (1.01–2.6 s).

## Sync and mix checks

- The 24-bit stereo WAV and AAC each run 498.000 s at 48 kHz. The music enters over May at 372.70 s. June retains its original gain of +4.8 dB.
- The full AAC measures −18.0 LUFS and −2.0 dBTP. June alone measures −17.9 LUFS and −3.7 dBTP. Within June the new effects occupy 452.30–464.10 in the authoring cut. The train and the workroom retain their earlier recordings.
- The 423 workroom, window and chip sounds move together by 22 s. From 464.00 to 486.25 s the WAV matches the corresponding samples from the previous June mix. Each stitch takes 0.25 s. The needle reaches bottom at 0.125 s and the feed moves at 0.183 s.
- Chrome and WebKit decoded the AAC offline at 44.1 and 48 kHz. At 48 kHz, all 101 checkpoints matched the reference with zero offset. At 44.1 kHz, Chrome rounded the full duration down by one sample.

Cache the [July instruments](../july/music.md#rebuild-the-recording) with `python3 tools/july-samples.py`. Run `uv run --offline tools/june-score.py` from the project root with Node, FFmpeg, the cached Python packages and `working/may/score.wav`. The script writes `working/june/score.wav` and `public/june/score.m4a`.
