# Sunlight, Returned

[October’s lead sheet](music.abc) starts on the D that closes September. The harp and cellos play D, E, F♯, A, D in the pickup. The first three bars keep September’s 144 beats per minute. Bar four picks up to 150 as the satellite unfolds.

At 0:20 the bows lift. One high D hangs in the room as the piano plays the five notes. Cellos start the climb at 0:26 and the first wave of paper reaches the library at 0:31. The cymbal roll takes seven seconds to reach its crest. At 0:39 the horns, violins and trumpets play the piano’s phrase in octaves, taking twice as long to reach the high D. Trombones and tuba enter under the first stroke of light on 722.

The flute answers the oboe as the compass turns. Over the three manuscripts, violas, clarinet and flute hold D in three octaves while the bass descends through B, B♭ and A. As the moon rises, the short bows recede. The woodwinds carry the melody into the quasi-Riemann result at 1:22. The broad phrase comes back at 1:30 with one extra E on the way up. A low D opens the withdrawal at 1:38. The short bows return with the storm at 1:47.

The melody drops out under the false tip. The printer brings it back one desk at a time. Harp triplets follow the threads leaving the red binding and the brass returns when the book opens at 3:58.2. The strings hold B through the quotation at 4:07.8. At 4:43 the cellos play the five opening notes under the northern lights. The tune leaves the first beats of bars 182–184 to the three signals carrying the haiku.

At 3:06.7 the tune stops for the junior hires, and the running bows and drums stop with it. The harp and plucked violins take one note for every three badges. For 27% they run up two octaves and ring. For 9% they begin the same run and break off after three notes. A second of near silence follows. At 3:11.3 low strings answer with the falling line of the next scene.

The [orchestration](../../tools/october-orchestra.py) uses [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) recordings. The [July library](../july/music.md#rebuild-the-recording) supplies the strings, piano, harp, flute, horns, trumpet, timpani, bass drum and cymbals. The oboe, clarinet, trombone, tuba and long suspended cymbal roll share the [Riemann sample folder](../../tools/october-samples.py).

## Render just the score

Run these from the project root with FFmpeg, Python and uv. The first two commands check the instrument libraries and fetch missing samples.

```sh
python3 -B tools/july-samples.py
python3 -B tools/october-samples.py
uv run tools/october-orchestra.py
uv run tests/october-score.py
```

The two seconds of `working/october/mix/bridge.wav` overlap September. `October-Music.wav` in the same directory starts on the first frame of October and runs 4:59.

## Mix the chapter and authoring cut

The [effects notes](foley/README.md) credit the recordings and describe both illustrated voices. The mix reads the checked-in FLACs directly. After the instrument library is available, run the following from the project root with the 14:33 lossless September master at `working/september/review.wav`.

```sh
uv run tools/october-mix.py --master
uv run tests/october-score.py
uv run tests/october-foley.py
uv run tests/october-sound.py
```

The first command also replaces `public/october/review.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/october/review.m4a` brings it back.

To audition October alone, omit `--master`. Use `--cache-music` to reuse a previous orchestral render while adjusting effects. The isolated effects and chapter mix are `October-Foley.wav` and `October-Preview.wav` in `working/october/mix/`.

The full render preserves the first 14:31 of September’s master sample for sample. It writes a 24-bit stereo WAV to `working/october/review.wav` and a fast-start 48 kHz AAC-LC file to `public/october/review.m4a`. The AAC measures −17.8 LUFS and −1.9 dBTP across 19:32. October alone measures −17.8 LUFS and −3.0 dBTP. The 166 kbps encoding leaves room for the opening within [the host’s 25 MiB asset limit](https://developers.cloudflare.com/workers/platform/limits/#static-assets). With the 32-second opening, the soundtrack runs 20:04.
