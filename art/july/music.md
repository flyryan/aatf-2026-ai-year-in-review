# July score

The Fable train resumes at 8:18. The score fits 44 bars in 80 seconds. The quarter note stays at 132 BPM. The bass leaves space at the start of each beat, and the plucked strings pick up a second line in sixteenth notes as the city lights up.

| July time | What to listen for |
| --- | --- |
| 0:00 | The opening’s D, E, F♯, A, D melody returns over an electric bass. The signal turns green on the fourth beat. June’s locomotive pulls away while the kick holds a steady pulse. |
| 0:07 | Three rows turn on the scoreboard. The stands fill the stereo field before the camera reaches the pitch. |
| 0:14 | Five kicks pass the ball, two beats apart. Flutes follow the paths rising off the pitch. |
| 0:28 | The top of the orchestra drops out. The vault lock resonates over a low B. Electric keys return as the log comes together. |
| 0:43 | Brass and strings return. The harp follows the panels around the globe. |
| 0:56 | Paper rustles over a low string line and a piano. |
| 1:04 | The key moves up a whole tone. The melody doubles its pace on the processor and stretches back out over the last crossing. |

The [lead sheet](July.abc) contains the melody and chords. The string, wind, brass and percussion parts use recordings from [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/). The 24-inch kick, brushed and struck drums and hi-hats come from [Karoryfer’s Big Rusty Drums](https://shop.karoryfer.com/pages/free-big-rusty-drums). Both libraries use CC0. The train reuses [June’s field recordings](../june/music.md#railway-recordings).

## Rebuild the performance

Start with the lossless June master in `working/june/score.wav`. The first command downloads and checks individual samples against their pinned Git objects. The remaining commands work offline with FFmpeg, NumPy and SciPy cached.

```sh
python3 -B tools/july-samples.py
uv run --offline tools/july-parts.py
uv run --offline tools/july-arrangement.py
uv run --offline tools/july-kit.py --master
```

The production files in `working/july/orchestra` keep the orchestra and kit separate. The orchestra and drummer start at July’s first frame. The effects file begins two seconds earlier for the pickup. The browser receives the finished AAC only.

The lossless master matches June through 8:16.70. The new phrase then overlaps the last 1.30 seconds of June’s piano. The full AAC runs 9:38 at 48 kHz stereo. Loudness measured −18.0 LUFS for the film and −17.8 LUFS for July, with a full-film true peak of −2.0 dBTP.
