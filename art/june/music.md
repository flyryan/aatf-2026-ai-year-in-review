# June score and sound cues

June runs from 6:14 to 8:18 in the authoring cut and 6:46 to 8:50 with Previously. Electric piano picks up the D and A that linger over May’s closing book. The switchboard sets a pace of 144 beats per minute. The station bell repeats the five notes from the opening’s terminal windows, D, E, F♯, A and D. The same notes return as the chip lights up. The train’s wheels sound in pairs as each axle crosses a joint in the rails. Their timing follows the distance the engine travels. The bass and electric piano carry the music without a wire-brush backbeat.

Cue times below are seconds from June’s first frame. Add 374 for the authoring cut or 406 with Previously. The last column gives integrated loudness for each passage of the AAC.

| June | Scene | Cues | LUFS |
| --- | --- | --- | ---: |
| 0–9 | Claude finds the setting | Five small toggles click over and back between 2.55 and 4.50. The lever snaps at 4.90. Twenty-one relays click from left to right between 5.05 and 7.55. The camera turns toward the train at 8.40. | −17.5 |
| 9–17 | Fable 5 | Harp and bell sound at 10.909. The signal turns green at 12.273. The first exhaust stroke at 12.909 gives way to faster, shorter strokes as the train reaches full speed at 16.064. A bridge pier passes at 15.87. | −17.6 |
| 17–28 | A day in the rail yard | Five bars of 1.8 s start at 17.164. Seventy-six lamps drop their relays and ring as they turn green, from 15.1 to 23.2. The lantern on the footbridge clears on the last bar, at 24.364. Steam comes up through the deck from 25.91. | −15.4 |
| 28–39 | Sony Ace | The board flips at 28.635–29.320 and 33.771–34.600. Paddle hits at 30.369 and 31.063 lead to table bounces at 30.708 and 31.410. Air passes over the roof at 38.416. | −16.7 |
| 39–49 | Anthropic suspends both models | The wheels rumble into view. The signal turns red at 40.400. Steel brakes squeal from 40.545 until the wheels stop at 43.364. The coupling knocks and the driver releases the steam. | −18.4 |
| 49–60 | First Proof | The two halves of the melody come into tune at 53.062 and 55.972. D, F♯ and A mark the reviewers at 57.487, 57.749 and 58.012. | −15.9 |
| 60–69 | Lab yields | Five drops rise in pitch from 62.178 to 63.510. Seven more follow from 64.941 to 66.660. A high D rings at 66.840, and its chord carries into the workshop. | −16.9 |
| 69–79 | Eight robots fit pins | The first pin strikes the rim at 71.12 and touches it again, more softly, at 72.22. Eight notes spread across the stereo field from 72.38 to 74.68. Pins seat on alternate sides every 0.306 s from 75.120 to 77.262. A bell sounds at 77.41. | −18.6 |
| 79–90 | Five Eyes warning | Five plucked notes follow the turning globe at 79.49, 80.15, 82.24, 83.06 and 83.42. Twenty-nine attacks strike the globe, slowly at first and then ever faster. Each blow is a kettledrum tuned to the chord. The bass climbs from E through F to F♯ and stays there while the strings pile up on the dominant. Nothing resolves. At 90.20 the music breaks off and the sewing machine is alone in the room. | −16.3 |
| 90–102 | Garment workroom | The pedal starts 24 stitches at 91.80. The camera clicks at 95.06. The pedal releases at 97.80 and cloth slides across the table at 99.30. Rain enters at 101.06. The room has no music. | −24.8 |
| 102–104 | Rainy window | Strings enter around 102.38 as the camera clears the factory. A low piano note follows at 102.52. The desk lamp switches on at 103.34. | −23.5 |
| 104–113 | Jalapeño | The first trace lights at 106.25. Pulses spread from 108.50 to 111.50. The five station notes resolve at 112.25. Two synthesizer tones separate at 112.50 as the city becomes a pair of neural traces. | −17.6 |
| 113–124 | Meta recording | Four soft tones travel from the scanner to the monitor. Each reaches pitch as a word appears at 115.60, 116.59, 117.58 and 118.75. A rising line at 119.72 brings in the snow. The two traces meet on D at 122.00. | −17.2 |

July can enter at 496.70 s over the piano’s D and a sustained A, with E still sounding above them.

The [globe cues](../../tools/june-globe.mjs) project each capital and panel into the frame. The [effects](../../tools/june-globe.py) use [July’s recorded harp and effects](../july/music.md#rebuild-the-recording) and [September’s spring and beads](../september/foley/README.md). Listen for B, F♯, E, G and B as the five warnings travel. The same file lists the attacks. Each one ends in a blow at the place where its arc lands: a recorded kettledrum on one of two notes of the chord, a short metal ring on two more that a phone can play, and a bass drum under the heavy ones. The farther an attack has come, the heavier it lands. The blows sound in the hall of the strings, and a faint breath of air leads into each. The first three ring on notes that the harp leaves free, so all five warnings stay clear. The score reads the same times, so every note of the climb falls on a landing.

## The rail yard

The train music pauses between its B minor and G major bars. Five new bars fill the gap. The bass climbs from E through F♯, G and A to D while the melody rises to the five station notes. Each bar adds players, and horns join in the second.

The driving wheels turn once in 0.9 s, or two beats. That puts a stroke of exhaust and a puff of smoke on every half beat, 0.225 s apart. [The cue sheet](../../tools/june-yard-cues.mjs) reads the lamps, the rail tips and the engine from the picture, so each sound takes its time, position and distance from what the camera sees. Lamps ring on notes from the current bar. Sparks crackle at the tips of the new rails, a hammer closes each joint on the train’s track off the beat, and the steel sings on A and D, which belong to all five chords.

## Railway recordings

The four mono 48 kHz FLAC excerpts in `art/june/rail` come from three [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings. Only the finished stereo mix ships to the browser.

- [Craig Smith, G47-16-Steam Train In Stop](https://freesound.org/people/craigsmith/sounds/438765/) supplies `rolling` (51–62 s) and `steel` (63–71.74 s). The two brake sounds use different parts of the same stop.
- [cauby43, Steam train leaving the station](https://freesound.org/people/cauby43/sounds/473904/) supplies `exhaust` (4.2–6.38 s). Each burst follows the crank through the same speed curve the film uses. In the yard it gets louder and brighter as the engine approaches.
- [Joseph Sardin, Steam locomotive, stop](https://bigsoundbank.com/steam-locomotive-stop-s3015.html) supplies `valve` (1.01–2.6 s).

## Sync and mix checks

- The 24-bit stereo WAV and AAC each run 498.000 s at 48 kHz. The music enters over May at 372.70 s. June retains its original gain of +4.8 dB.
- The full AAC measures −17.8 LUFS and −1.9 dBTP. June alone measures −17.2 LUFS and −1.9 dBTP. The music of the station, the brakes, the proof and the lab moved nine seconds later without a change to the notes. From 28 to 56 s the WAV matches the earlier mix at that offset.
- The 423 workroom, window and chip sounds move together by 22 s. From 464.73 to 486.25 s the WAV matches the corresponding samples from the previous June mix. Each stitch takes 0.25 s. The needle reaches bottom at 0.125 s and the feed moves at 0.183 s.
- Chrome and WebKit decoded the AAC offline at 44.1 and 48 kHz. At 48 kHz, all 101 checkpoints matched the reference with zero offset. At 44.1 kHz, Chrome rounded the full duration down by one sample.

Cache the [July instruments](../july/music.md#rebuild-the-recording) with `python3 tools/july-samples.py`. Run `uv run --offline tools/june-score.py` from the project root with Node, FFmpeg, the cached Python packages and `working/may/score.wav`. The script writes `working/june/score.wav`. It also replaces `public/june/score.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/june/score.m4a` brings it back.

Every later master includes June, and the opening has had its own sound pass since. After a new render, carry only the edited June passage into the current masters from June through December. [The packet splice](../../tools/november-audio/player.py) keeps the rest of each AAC file as it was. The rail yard occupies 386.5–449 s in the authoring cut.
