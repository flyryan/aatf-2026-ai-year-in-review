# April music cues

Times are seconds from the first frame of the opening. April runs from 169 to 232. The new strings enter under March’s final chord at 167.73. The combined master preserves the earlier chapters through 167.70. The sketch and the three scenes that follow retain their original mixes, shifted 24 seconds later.

| Picture | Time | Sound |
| --- | --- | --- |
| April 7 · Project Glasswing | 169.02 | A low B changes the harmony under March’s D and A. |
| | 170.56, 171.61, 172.68 | A small brass hinge clicks at the start of each downstroke. |
| | 170.80–174.90 | The butterfly rises. Harp, glass and clarinet play January’s A, D, E and F♯. |
| | 175.08 | Plucked strings mark the start of Anthropic’s Firefox test. |
| | 177.60, 178.02 | Two glass notes mark the two successful Opus 4.6 attempts. |
| | 180.50–183.20 | 181 reflections sweep across the wings in three passes. |
| | 183.20–185.00 | The horn and strings sustain D major as the last reflection rings. |
| | 185.15 | The clarinet and piano take over as the story turns to who can use Mythos. |
| | 186.62, 188.14 | Two longer wingbeats slow the descent. |
| | 189.87 | The butterfly lands and the brass key taps the wood. |
| | 191.74 | The lower strings carry D and A into the sketch. |
| April 13 · Erdős problem 1196 | 194.42, 195.43, 196.55 | The pencil writes 6, 10 and 15. |
| | 198.18, 199.16, 200.14 | Each shared factor adds a note to the chord. |
| April 20 · Kimi | 202.80 | The piano picks up January’s flight melody just before the cut. |
| | 205.40–206.70 | The first new flock crosses from left to right. Woodwinds join the strings. |
| | 206.70–208.00 | The second flock crosses from right to left. The horn enters below the melody. |
| | 210.48 | One close pass moves from left to right. The piano holds D into the next shot. |
| April 21 · Firefox | 211.42 | The roller motor starts. |
| | 212.00–217.60 | The press makes 271 contacts. The first strokes are distinct, then they merge into a steady roll. |
| | 219.10 | The stamp strikes the top sheet once. |
| April 22 · Sony Ace | 221.62–224.58 | The orchestra holds long notes. Bat and ball set the rhythm. |
| | 225.04 | Skunky catches the ball. The piano comes back at 225.26. |
| | 227.24–227.477 | The scorecard turns. The ring clicks at 227.342, then the card lands. |
| | 228.13, 228.55 | The December and March counts of professionals Ace beat click into place. |
| | 228.87–232.00 | The piano plays D, A, F♯ and E as the view settles on the journal. |
| | 229.41 | A soft tap lands on the publication date. |

## Reflections in the glass

The first two notes sound separately, A5 on the left and D6 on the right. The 181 notes that follow travel left to right, back to the left and across to the right again. Each pass lasts 0.90 seconds. The chord beneath the wings moves from G major to B minor to A7. The final reflection sounds F♯6 over D major.

For elapsed film time `t`, clamp `u = (t - 180.50) / 2.70` to the range 0 through 1. The count starts at zero. From 180.50 onward, use `1 + Math.floor(180 * (.16 * u + .84 * u * u) + 1e-8)`. Each note starts when the count changes.

## A chord made from 2, 3 and 5

The three notes use the same base frequency, D3 at 146.832 Hz. Each pair’s common factor multiplies that frequency. All three notes continue to ring together.

| Pair | Factor | Strike | Frequency |
| --- | --- | --- | --- |
| 6 and 10 | 2 | 198.18 | 293.66 Hz |
| 6 and 15 | 3 | 199.16 | 440.50 Hz |
| 10 and 15 | 5 | 200.14 | 734.16 Hz |

## Roller timing

For elapsed film time `t`, clamp `u = (t - 212) / 5.6` to the range 0 through 1. Before 212 seconds the count is zero. After the first contact, the count is `1 + Math.floor(270 * (.12 * u + .88 * u * u) + 1e-8)`. The score inverts that curve to place a short brass contact on every count. The motor coasts to a stop at 217.89, leaving space for the stamp.

## The rally

| Time | Contact | Position |
| --- | --- | --- |
| 221.62 | Opponent drives | Far left |
| 222.15 | Ball strikes table | Right of center |
| 222.57 | Ace returns | Near right |
| 223.11 | Ball strikes table | Left of center |
| 223.54 | Opponent returns | Far left |
| 224.03 | First bounce | Right of center |
| 224.58 | Second bounce | Near right |
| 225.04 | Paw catch | Near right |

Each contact has the same hollow ball sound. The paddle and tabletop vibrate at different frequencies. Short floor and wall reflections give the rally its distance. A softer second bounce makes the miss audible.

## Handoff and reproduction

May can enter around 230.6 seconds under the last E, with a sustained D and A below it. Run `uv run --offline tools/april-score.py` with the dependencies cached, FFmpeg on the path and `working/march/score.wav` in place. The script writes `working/april/score.wav` and `public/april/score.m4a`. Both are 232 seconds in 48 kHz stereo. The instruments and sound effects are synthesized locally.
