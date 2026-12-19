# September sound recordings

[September’s foley script](../../../tools/september-foley.py) uses these [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recordings alongside [June’s train](../../june/music.md#railway-recordings) and [July’s effects](../../july/foley/README.md). Each FLAC contains a mono, 48 kHz, 16-bit excerpt. The times below refer to the original BigSoundBank WAV files and high-quality Freesound MP3 previews.

| FLAC | Source and recordist | Start in seconds | Length in seconds |
| --- | --- | --- | --- |
| `river` | [Beach, Small Waves](https://bigsoundbank.com/beach-small-waves-s0265.html) by DenisChardonnet | 1.400 | 7.120 |
| `spray` | [Splash, Big #1](https://bigsoundbank.com/splash-big-1-s1519.html) by Joseph Sardin | 0.255 | 2.260 |
| `crystal` | [Chimes “Dream” #1](https://bigsoundbank.com/chimes-dream-1-s2079.html) by Joseph Sardin | 0.045 | 2.170 |
| `metal` | [Clang rake single](https://freesound.org/people/Fionnsty/sounds/273968/) by Fionnsty | 0.040 | 1.750 |
| `spring` | [Large spring](https://bigsoundbank.com/large-spring-s0206.html) by Joseph Sardin | 39.935 | 1.880 |
| `break` | [Steel Spring Bear Trap](https://freesound.org/people/fractionalist/sounds/644245/) by fractionalist | 0.744 | 1.186 |

## Audition a change

Run these from the repository root after rendering the September feature and orchestra. Omit `--cache-music` to perform the score with the local instrument library.

```sh
uv run tools/september-mix.py --candidate --cache-music
uv run tests/september-sound.py
```

The candidate in `working/september/soundstage/` starts on the first frame of September. Listen to `September-Preview.wav` for the full mix and `September-Foley.wav` to check effects in isolation. The standalone feature in the middle of the chapter has its own approved mix. Its separate effects are in `working/september/mix/Foley.wav`. Only the finished stereo soundtrack ships with the player.
