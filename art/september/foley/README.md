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
| `coin` | [Coin in cup #1](https://bigsoundbank.com/coin-in-cup-1-s0339.html) by DavidGreck | 0.000 | 0.724 |
| `tiles` | [Beads Falling Onto Wood](https://freesound.org/people/juliansmart/sounds/345511/) by juliansmart | 2.811 | 1.437 |
| `current` | [Underwater](https://freesound.org/people/colorsCrimsonTears/sounds/547522/) by colorsCrimsonTears | 0.092 | 5.780 |
| `drops` | [Hydrophone water bubbles 4](https://freesound.org/people/thaighaudio/sounds/349885/) by thaighaudio | 12.022 | 5.680 |
| `drawer`, `shut` | [Filing Cabinet Drawer Open/Close](https://freesound.org/people/SamsterBirdies/sounds/581404/) by SamsterBirdies | 0.768, 2.910 | 1.020, 1.370 |
| `file`, `card`, `fibre` | [Paper Shuffle and Stack](https://freesound.org/people/moose13088/sounds/182889/) by moose13088 | 3.331, 14.496, 33.044 | 0.956, 1.341, 2.721 |
| `press`, `stack` | [Paper Shuffle and Stack](https://freesound.org/people/moose13088/sounds/182889/) by moose13088 | 0.354, 4.291 | 1.293, 1.498 |
| `bin`, `lid` | [Trash can lid, openclose](https://freesound.org/people/cfedorek16/sounds/660566/) by cfedorek16 | 0.244, 2.480 | 1.200, 0.650 |
| `reach` | [Servomotor 1, 180° #2](https://bigsoundbank.com/servomotor-1-180-2-s2912.html) by Joseph Sardin | 0.000 | 0.642 |
| `wrist` | [Servomotor 2, 90° #1](https://bigsoundbank.com/servomotor-2-90-1-s2919.html) by Joseph Sardin | 0.000 | 0.400 |

## Follow the camera and the arm

The [portal motion](../../../tools/navier-portal.mjs) samples the camera and waterline at 120 Hz in both layouts. The [sound](../../../tools/navier-portal.py) follows the turning crest with `river` and `spray`. The low pressure stays near the centre so it survives on one speaker. Listen from 0:24.18 of the standalone film. The mouth opens at 0:29.42. At 0:29.95 the lens goes under, leaving `current` and the hydrophone bubbles. The surface crosses the centre of the lens at 0:30.68. Water falls away to the left while air follows the turn out to the rail at 0:33.31.

The [kitchen cues](../../../tools/september-reach.mjs) follow the two joints and the lid on the September clock. The lid opens at 2:51.05 and reaches its stop at 2:51.54. The carton brushes the rim at 2:52.36 and lands inside at 2:52.519. The lid starts down at 2:52.94 and shuts at 2:53.404.

## Audition a change

Run these from the repository root after rendering the September feature and orchestra. Omit `--cache-music` to perform the score with the local instrument library.

```sh
uv run tools/september-mix.py --candidate --cache-music
uv run tests/september-sound.py
```

The candidate in `working/september/soundstage/` starts on the first frame of September. Listen to `September-Preview.wav` for the full mix and `September-Foley.wav` to check effects in isolation. The standalone feature in the middle of the chapter has its own approved mix. Its separate effects are in `working/september/mix/Foley.wav`. Only the finished stereo soundtrack ships with the player.
