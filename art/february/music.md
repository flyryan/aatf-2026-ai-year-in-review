# February music cues

All times are seconds from the first frame of the opening. In the combined master the first 91.08 seconds are sample-identical to January. The last D chord from the Mars map carries over the cut to the press. Both original January files stay intact.

| Time | Picture and sound |
| --- | --- |
| 91.08–92.45 | Strings sustain the chord. An A and an E on the piano set the pace of the press. |
| 92.45–98.45 | Each of 16 lanes starts on a brass key stroke, one every 400 milliseconds. The plucked strings play four, eight, twelve and finally sixteen notes per bar. |
| 99.65, 100.45, 101.25 | Three louder strokes move from left to right for x86, ARM and RISC-V. The piano answers each stroke. |
| 105.00 | When the camera isolates one change at Stripe, the machinery stops and one D rings out. |
| 107.55 | The review stamp hits the wood and lifts 83 milliseconds later. |
| 108.15–111.90 | A thousand short contacts accelerate until they sound like a single roller. |
| 113.00–121.00 | The music box plays the windmill melody on piano and bass. The last key releases at 120.995. |
| 121.01–121.90 | The last E resolves to D. Piano and bass sustain the note as the windmill folds into the case. |
| 122.03–123.27 | The postcard turns into a puzzle. Each pivot makes a quiet wooden click as the enamel tile lands. |
| 123.38, 124.63, 125.13, 127.38 | The first tiles of each sail turn. The piano repeats the three-note phrase at a new pitch for each sail. |
| 128.25–131.00 | A chime lands on the center glint. The piano plays the melody back down while the strings sustain the chord. |

## The counter

Let `u` run from 0 at 108.15 seconds to 1 at 111.90 seconds. The counter reads `round(1 + 999 * (251 ** u - 1) / 250)`. The first impression is at 108.15. The thousandth is at 111.90. Each contact gets softer as more of them overlap.

## The windmill theme

The piano uses January's exact notes at 120 beats per minute. The four bars begin at 113, 115, 117 and 119 seconds. The moving key strikes at the start of each note. The hammer and string ring beyond the release. Bass notes share the same clock. Middle C is MIDI 60.

### Piano

| Strike | Release | Pitch | MIDI |
| --- | --- | --- | --- |
| 113.000 | 113.730 | D4 | 62 |
| 113.750 | 114.000 | E4 | 64 |
| 114.000 | 114.445 | F♯4 | 66 |
| 114.500 | 114.875 | A4 | 69 |
| 114.875 | 115.490 | D5 | 74 |
| 115.500 | 115.860 | B4 | 71 |
| 115.875 | 116.220 | A4 | 69 |
| 116.250 | 116.465 | F♯4 | 66 |
| 116.500 | 116.840 | B4 | 71 |
| 116.875 | 117.685 | E5 | 76 |
| 117.750 | 117.980 | C♯5 | 73 |
| 118.000 | 118.340 | A4 | 69 |
| 118.375 | 118.685 | F♯4 | 66 |
| 118.750 | 118.990 | E4 | 64 |
| 119.000 | 119.665 | D4 | 62 |
| 119.750 | 120.000 | E4 | 64 |
| 120.000 | 120.340 | G4 | 67 |
| 120.375 | 120.715 | F♯4 | 66 |
| 120.750 | 120.995 | E4 | 64 |

### Bass

| Strike | Release | Pitch | MIDI |
| --- | --- | --- | --- |
| 113.000 | 115.000 | D2 | 38 |
| 115.000 | 117.000 | G1 | 31 |
| 117.000 | 119.000 | C♯2 | 37 |
| 119.000 | 120.000 | E2 | 40 |
| 120.000 | 121.000 | A1 | 33 |

The first 18 tiles settle before 125.6 seconds. The outer tiles of the next two sails start to turn at 126.54 and 126.92, once the second result appears. Each contact still follows its own tile by 344 milliseconds. The melody stays on the same beat.

## Into March

The last two piano notes sound at 128.993 and 129.485. The strings hold a D major chord. Bring the next phrase in under the fade around 129.6.

## Reproduction

Run `uv run --offline tools/february-score.py` with `working/january/score.wav` in place and the project dependencies cached. It creates the 24-bit master in `working/february/score.wav` and the browser audio in `public/february/score.m4a`. Both are 131 seconds and use 48 kHz stereo.

Every sound was synthesized locally. The scene describes Lyria 3. The piano recording comes from the film’s original windmill theme in January.
