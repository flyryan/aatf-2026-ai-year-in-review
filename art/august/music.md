# August score

The last bar of [July](../july/music.md) and the first bar of [August](August.abc) share a high D. As the train crosses the viaduct, the two violin sections change bows at different times to hold that note. The harp and short strings keep playing sixteenths underneath. The bass drum and timpani finish the bar at 132 beats per minute and carry the rhythm into August at 138. The melody moves up to E as the train enters the clouds.

| August | What to listen for |
| --- | --- |
| 0:00 | The wheel recording travels with the train. The fifth note lights the five-star pattern, the sixth adds a star, and the final two pick out the gold and blue triangles. Those two accents sit just left and right of centre. |
| 0:06 | Wind rises over the carriage. Three breaths of the same air sound the forecast notes. |
| 0:12 | Four switches click as the four lamps come on. The pages follow the speed of the moving calendar. |
| 0:26 | A motor starts as the dial becomes a film reel. The editor displays six seconds of the actual orchestral waveform. |
| 0:32 | The phone sounds three notes of G major, one per translated phrase. A soft rush follows Skunky’s raised paw. |
| 0:38 | The markers move together along the baseline. A glass tone rises to +10%, then a second falls to −11%. Each settles with its dot. |
| 0:46 | The four lines of type make four soft impressions. Twenty-two of the 25 fans slow to a stop. The last three continue turning. |
| 0:58 | Nine notes rise as the board fills. The strings carry two more beats as the counter holds at 183. Two turns of the wheel lead into the roll. The bell rings at 1:04.02 and the stadium crowd takes over. |
| 1:05 | The runner takes 28 steps, two landings per beat. The ankle motors sound while the feet are in the air. |
| 1:11 | A brief electrical release marks the end of each chip run. The clock rewinds between them. |
| 1:19 | The first arc rises after two seconds on the grid. Soft glass notes follow all 95 light paths in stereo. The upper reflections share a D across the changes of harmony. The red group enters in a lower register. |
| 1:25 | The high strings return. A soft piano note follows the camera through the hospital monitor. The final chord opens over the Thames. |

## Rebuild the master

The score uses the instruments listed in [July’s recording notes](../july/music.md#rebuild-the-recording), [the railway recordings](../june/music.md#railway-recordings) and [recorded effects](../july/foley/README.md). The [orchestration](../../tools/august-orchestra.py), [mixer](../../tools/august-mix.py) and player share the [cue times](cues.json).

The runner’s [footsteps](foley/tread.flac) come from [Footsteps Running On Concrete Floor Fast Pace by ralph.whitehead](https://freesound.org/people/ralph.whitehead/sounds/565708/), a [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recording. The 48 kHz, 16-bit mono excerpt covers 2.000–5.000 seconds of the [high-quality MP3](https://cdn.freesound.org/previews/565/565708_1971023-hq.mp3). Eight landings alternate between the near and far feet.

With the July instruments and `working/july/score.wav` available, run the following from the repository root.

```sh
uv run tools/august-mix.py --master
npm run august:site
```

The first command also replaces `public/august/score.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/august/score.m4a` brings it back.

Run `uv run tests/august-sound.py` after mixing to check timing, pitch contours and the harmony from the first moving light through the final trail against the animation. The mixer writes the music, effects and chapter mix to `working/august/mix`. The two seconds of new orchestration that play over July are in `bridge.wav`. Use `--cache-music` only for changes to the effects when the orchestration, lead sheet and tempo are unchanged. The master build compares every PCM sample before 9:38 with July and checks the level on both sides of 9:40 in the WAV and AAC. It replaces `working/august/score.wav` and `public/august/score.m4a` after those checks pass.

| Stereo master | Full 11:13 | August 1:33 |
| --- | --- | --- |
| 48 kHz WAV | −17.9 LUFS, −2.1 dBTP | −17.8 LUFS, −3.0 dBTP |
| 192 kbps AAC | −17.9 LUFS, −2.0 dBTP | −17.8 LUFS, −3.1 dBTP |
