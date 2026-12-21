# Sunlight, Returned

[October’s lead sheet](music.abc) starts on the D that closes September. The harp and cellos play D, E, F♯, A, D in the pickup. The violins take the first four notes up an octave during the launch. The winds take the tune through the close-up of the chip. At 3:23 the cellos bring those five notes back over the northern lights. In bars 132–134 the melody leaves the first beat free for the three signals that carry the haiku.

The first three bars keep September’s 144 beats per minute. Bar four picks up to 150. Through bars 19–24 the players gain one beat, easing back to 150 by bar 25. Three pages lift, then the cellos and horns climb as the rest of the papers leave their shelves. Just before 0:25.8 the players pull back for a fraction of a beat. Brass, timpani and high strings return together when the light reaches the 7 in 722. The phrase continues through the glass at 0:29. As the camera returns to the desk, the lower strings leave room for the sound of three stamps. The upper melody drops out for the false tip. The printer brings it back one desk at a time. A synthesized glass tone plays between the bows, moving up an octave when the lights come on at 2:32.

Harp triplets follow the threads leaving the red binding. The full orchestra returns on the first beat of bar 105 at 2:46.2, when the book opens. Three days of the story pass before a related chord sounds at 3:13.4. The strings hold B as the ribbons fall. The room stays quiet through the rest of the quotation until the book leaves its shelf again.

The [orchestration](../../tools/october-orchestra.py) uses [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) recordings from the [July instrument library](../july/music.md#rebuild-the-recording). The low percussion comes from sampled orchestral bass drums and timpani. Cymbal swells mark the larger arrivals.

## Render just the score

Run these from the project root with FFmpeg, Python and uv. The first command checks the instrument library and fetches missing samples.

```sh
python3 -B tools/july-samples.py
uv run tools/october-orchestra.py
uv run tests/october-score.py
```

The two seconds of `working/october/mix/bridge.wav` overlap September. `October-Music.wav` in the same directory starts on the first frame of October and runs 3:39.

## Mix the chapter and authoring cut

The [effects notes](foley/README.md) credit the recordings and describe both illustrated voices. The mix reads the checked-in FLACs directly. After the instrument library is available, run the following from the project root with the 14:33 lossless September master at `working/september/review.wav`.

```sh
uv run tools/october-mix.py --master
uv run tests/october-score.py
uv run tests/october-foley.py
uv run tests/october-sound.py
```

To audition October alone, omit `--master`. Use `--cache-music` to reuse a previous orchestral render while adjusting effects. The isolated effects and chapter mix are `October-Foley.wav` and `October-Preview.wav` in `working/october/mix/`.

The full render preserves the first 14:31 of September’s master sample for sample. It writes a 24-bit stereo WAV to `working/october/review.wav` and a fast-start 48 kHz AAC-LC file to `public/october/review.m4a`. The AAC measures −17.9 LUFS and −1.9 dBTP across 18:12. October alone measures −18.0 LUFS and −2.4 dBTP. The 176 kbps encoding leaves room for the opening within [the host’s 25 MiB asset limit](https://developers.cloudflare.com/workers/platform/limits/#static-assets). With the 32-second opening, the soundtrack runs 18:44.
