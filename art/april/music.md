# April music cues

Times are seconds from the first frame of the opening. April runs from 169 to 236. The new strings enter under March’s final chord at 167.73. The combined master preserves the earlier chapters through 167.70. The four-second pan has its own music. At mixdown the original wing, sketch, flight, press and rally cues all move four seconds later.

| Picture | Time | Sound |
| --- | --- | --- |
| Windmill to key | 169.00–173.00 | The clarinet answers the piano. A harp harmonic sounds as the key comes into view. |
| April 7 · Project Glasswing | 173.02 | A low B changes the harmony under March’s D and A. |
| | 173.78, 175.22, 176.74 | A small brass hinge clicks at the start of each downstroke. |
| | 174.80–178.90 | The butterfly rises. Harp, glass and clarinet play January’s A, D, E and F♯. |
| | 179.08 | Plucked strings mark the start of Anthropic’s Firefox test. |
| | 181.60, 182.02 | Two glass notes mark the two successful Opus 4.6 attempts. |
| | 184.50–187.20 | 181 reflections sweep across the wings in three passes. |
| | 187.20–189.00 | The horn and strings sustain D major as the last reflection rings. |
| | 189.15 | The clarinet and piano take over as the story turns to who can use Mythos. |
| | 190.62, 192.14 | Two longer wingbeats slow the descent. |
| | 193.87 | A glass bell sounds as the butterfly lands. The higher notes swell with the glint and fade over the harp. |
| | 195.74 | The lower strings carry D and A into the sketch. |
| April 13 · Erdős problem 1196 | 198.42, 199.43, 200.55 | The pencil writes 6, 10 and 15. |
| | 202.18, 203.16, 204.14 | Each shared factor adds a note to the chord. |
| April 20 · Kimi | 206.80 | The piano picks up January’s flight melody just before the cut. |
| | 209.40–211.20 | The first new flock enters from the left. Each plane advances the count by one. |
| | 211.20–213.00 | The second flock enters from the right as the number rolls from 200 to 300. |
| | 214.48 | One close pass moves from left to right. The piano holds D into the next shot. |
| April 21 · Firefox | 215.42 | The roller motor starts. |
| | 216.00–221.60 | The press makes 271 contacts. The first strokes are distinct, then they merge into a steady roll. |
| | 223.10 | The stamp strikes the top sheet once. |
| April 22 · Sony Ace | 225.62–228.58 | The orchestra holds long notes. Bat and ball set the rhythm. |
| | 229.04 | Skunky catches the ball. The piano comes back at 229.26. |
| | 231.24–231.477 | The scorecard turns. The ring clicks at 231.342, then the card lands. |
| | 232.13 | The December score clicks to 1. |
| | 232.55, 232.87, 233.19 | The March score flips through 1 and 2 before settling on 3. |
| | 232.87–236.00 | The piano plays D, A, F♯ and E as the view settles on the journal. |
| | 233.11–233.41 | A pencil draws one line beneath the publication date. |

## Reflections in the glass

The first two notes sound separately, A5 on the left and D6 on the right. The 181 notes that follow travel left to right, back to the left and across to the right again. Each pass lasts 0.90 seconds. The chord beneath the wings moves from G major to B minor to A7. The final reflection sounds F♯6 over D major.

For elapsed film time `t`, clamp `u = (t - 184.50) / 2.70` to the range 0 through 1. The count starts at zero. From 184.50 onward, use `1 + Math.floor(180 * (.16 * u + .84 * u * u) + 1e-8)`. Each note starts when the count changes.

## A chord made from 2, 3 and 5

The three notes use the same base frequency, D3 at 146.832 Hz. Each pair’s common factor multiplies that frequency. All three notes continue to ring together.

| Pair | Factor | Strike | Frequency |
| --- | --- | --- | --- |
| 6 and 10 | 2 | 202.18 | 293.66 Hz |
| 6 and 15 | 3 | 203.16 | 440.50 Hz |
| 10 and 15 | 5 | 204.14 | 734.16 Hz |

## Roller timing

For elapsed film time `t`, clamp `u = (t - 216) / 5.6` to the range 0 through 1. Before 216 seconds the count is zero. After the first contact, the count is `1 + Math.floor(270 * (.12 * u + .88 * u * u) + 1e-8)`. The score inverts that curve to place a short brass contact on every count. The motor coasts to a stop at 221.89, leaving space for the stamp.

## The rally

| Time | Contact | Position |
| --- | --- | --- |
| 225.62 | Opponent drives | Far left |
| 226.15 | Ball strikes table | Right of center |
| 226.57 | Ace returns | Near right |
| 227.11 | Ball strikes table | Left of center |
| 227.54 | Opponent returns | Far left |
| 228.03 | Ball strikes table | Right of center |
| 228.58 | Ace drives the ball toward the camera | Near right |
| 229.04 | Paw catch | Near right |

Each contact has the same hollow ball sound. The paddle and tabletop vibrate at different frequencies. Short floor and wall reflections give the rally its distance. Both servo sweeps end with the sound of the ball striking Ace’s paddle.

## Handoff and reproduction

May can enter around 234.6 seconds under the last E, with a sustained D and A below it. Run `uv run --offline tools/april-score.py` with the dependencies cached, FFmpeg on the path and `working/march/score.wav` in place. The script writes `working/april/score.wav` and `public/april/score.m4a`. Both are 236 seconds in 48 kHz stereo. The instruments and sound effects are synthesized locally.
