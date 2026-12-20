# Sunlight, Returned

[October’s lead sheet](music.abc) starts on the D that closes September. The harp and cellos play D, E, F♯, A, D in the pickup. The violins take the first four notes up an octave during the launch. When the satellite answers at 3:25, the cellos stretch those five notes over the last five bars.

The first three bars keep September’s 144 beats per minute. The last 130 run at 150. The first strong arrival falls on the cut from the library to the stars at 0:21. The upper melody drops out for the false tip. The printer brings it back one desk at a time. Piano and soft strings leave room for Tao’s paraphrase at 1:44. A synthesized glass tone plays between the bows, moving up an octave when the lights come on at 2:34. The brass falls away for the quotation before the return to orbit.

The [orchestration](../../tools/october-orchestra.py) uses [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) recordings from the [July instrument library](../july/music.md#rebuild-the-recording). The low percussion comes from sampled orchestral bass drums and timpani. Cymbal swells mark the larger arrivals.

## Render just the score

Run these from the project root with FFmpeg, Python and uv. The first command checks the instrument library and fetches missing samples.

```sh
python3 -B tools/july-samples.py
uv run tools/october-orchestra.py
uv run tests/october-score.py
```

The two seconds of `working/october/mix/bridge.wav` overlap September. `October-Music.wav` in the same directory starts on the first frame of October and runs 3:33.
