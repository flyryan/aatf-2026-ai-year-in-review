# April music cues

Times are seconds from the first frame of the opening. April begins at 169. The opening, January, February and March masters stay intact. Only the combined master carries the new strings under March’s final chord, starting at 167.70.

| Picture | Time | Sound |
| --- | --- | --- |
| April 13 · Erdős problem 1196 | 170.42, 171.43, 172.55 | The pencil writes 6, 10 and 15. |
| | 174.18, 175.16, 176.14 | Each shared factor adds a note to the chord. |
| April 20 · Kimi | 178.80 | The piano picks up January’s flight melody just before the cut. |
| | 181.40–182.70 | The first new flock crosses from left to right. Woodwinds join the strings. |
| | 182.70–184.00 | The second flock crosses from right to left. The horn enters below the melody. |
| | 186.48 | One close pass moves from left to right. The piano holds D into the next shot. |
| April 21 · Firefox | 187.42 | The roller motor starts. |
| | 188.00–193.60 | The press makes 271 contacts. The first strokes are distinct, then they merge into a steady roll. |
| | 194.14 | The type block strikes the desk once. |
| April 22 · Sony Ace | 197.62–200.58 | The orchestra holds long notes. Bat and ball set the rhythm. |
| | 201.04 | Skunky catches the ball. The piano comes back at 201.26. |
| | 203.24–203.477 | The scorecard turns. The ring clicks at 203.342, then the card lands. |
| | 204.13, 204.55 | The December and March counts of professionals Ace beat click into place. |
| | 205.41 | A soft tap lands on the publication date. |
| | 204.87–208.00 | The piano plays D, A, F♯ and E as the view settles on the journal. |

## A chord made from 2, 3 and 5

The three notes use the same base frequency, D3 at 146.832 Hz. Each pair’s common factor multiplies that frequency. All three notes continue to ring together.

| Pair | Factor | Strike | Frequency |
| --- | --- | --- | --- |
| 6 and 10 | 2 | 174.18 | 293.66 Hz |
| 6 and 15 | 3 | 175.16 | 440.50 Hz |
| 10 and 15 | 5 | 176.14 | 734.16 Hz |

## Roller timing

For elapsed film time `t`, clamp `u = (t - 188) / 5.6` to the range 0 through 1. Before 188 seconds the count is zero. After the first contact, the count is `1 + Math.floor(270 * (.12 * u + .88 * u * u) + 1e-8)`. The score inverts that curve to place a short brass contact on every count. The motor coasts to a stop at 193.89, leaving space for the stamp.

## The rally

| Time | Contact | Position |
| --- | --- | --- |
| 197.62 | Opponent drives | Far left |
| 198.15 | Ball strikes table | Right of center |
| 198.57 | Ace returns | Near right |
| 199.11 | Ball strikes table | Left of center |
| 199.54 | Opponent returns | Far left |
| 200.03 | First bounce | Right of center |
| 200.58 | Second bounce | Near right |
| 201.04 | Paw catch | Near right |

Each contact has the same hollow ball sound. The paddle and tabletop vibrate at different frequencies. Short floor and wall reflections give the rally its distance. A softer second bounce makes the miss audible.

## Handoff and reproduction

May can enter around 206.6 seconds under the last E, with a sustained D and A below it. Run `uv run --offline tools/april-score.py` with the dependencies cached, FFmpeg on the path and `working/march/score.wav` in place. The script writes `working/april/score.wav` and `public/april/score.m4a`. Both are 208 seconds in 48 kHz stereo. The instruments and sound effects are synthesized locally.
