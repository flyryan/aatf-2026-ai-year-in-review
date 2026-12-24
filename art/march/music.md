# March music cues

Times are seconds from the first frame of the opening. The combined master retains every sample of February through 129.60. The new strings pick up the D chord from February’s puzzle while its piano fades.

| Time | Picture and sound |
| --- | --- |
| 129.60–131.00 | The violas hold F♯ as the bass falls toward B minor. |
| 132.25, 133.25, 134.00 | The brass dial locks on the first three experiments. Each lock follows a short turn of the ratchet. |
| 134.00–138.40 | The next 97 runs accelerate. The harp moves from four to eight notes per bar while each bar gets shorter. |
| 138.40 | The last tooth seats on a high D. Two lighter chimes follow at 138.485 and 138.614 as the sun comes up. |
| 140.31–141.20 | The glasses rise into view. The kitchen music rocks gently in triple time. |
| 142.15, 142.34 | D and F♯ sound near the right temple of the glasses. |
| 145.43–146.34 | The tea bag swings in toward the red cup. |
| 146.34 | The bag meets the tea. Small air bubbles rise, the porcelain rings at 146.576 and 146.662, and the ripples die away. |
| 151.45 | A short vibration accompanies the send gesture. A rising note travels from the phone toward the desk. |
| 153.25 | The mouse clicks on the folder. |
| 154.97, 155.11 | The mouse double-clicks the photograph. |
| 155.27, 155.92, 156.32 | The harp quotes the first three notes of January’s windmill melody. |
| 156.44–158.90 | A sustained high A and a rush of air carry the camera through the picture. The D chord stands on its third, F♯, and the bass climbs through G and A to the B of the next bar, so the phrase carries across the cut without closing. Small waves spread out across the board. |
| 158.00–161.73 | Four plucked notes, A, F♯, G and E, have led in from 156.78 under the held A, which steps down to F♯ at 159.02. The rails come into view over three notes from January’s windmill theme. |
| 161.73–162.62 | A tap releases the marble from the cup. A wooden knock marks its stop at the first wheel. |
| 163.00–165.65 | The camera pulls back over the board as the five notes from the opening rise to a high D. |
| 165.65–169.00 | Piano and flute answer with B, A, F♯, E and D. The last D rings over the surf. The bridge and sails stay still. |

## Timing the dial

For runs 4 through 100, `n` is the completed run number. Its contact time is `134 + 4.4 * Math.log2(1 + 63 * (n - 3) / 97) / 6`. The rate doubles six times. Run 4 lands at 134.52948, run 25 at 136.88522, run 50 at 137.65087 and run 100 at 138.40.

To drive the animation after 134 seconds, clamp `u = (t - 134) / 4.4` between zero and one. The dial position in completed runs is `3 + 97 * (2 ** (6 * u) - 1) / 63`. Apply `Math.floor(position + 1e-8)` for the visible count so that it changes on the sound of the lock. The dial moves one hundredth of a turn per click. The ratchet begins each turn `min(0.104, 0.57 * interval)` seconds before contact.

## Crossing the bridge

The bridge teeth sound at `161.92 + 0.9 * Math.acos(1 - 2 * i / 11) / Math.PI` for `i` from 1 through 10. The mechanism starts and stops slowly, moving fastest halfway through the turn.

| Crossing time | Piano pitch | MIDI |
| --- | --- | --- |
| 163.00 | D4 | 62 |
| 164.06 | E4 | 64 |
| 164.41 | F♯4 | 66 |
| 165.12 | A4 | 69 |
| 165.65 | D5 | 74 |

The flute and first violins double the line an octave up. The horn carries it an octave below the piano. For April, the next phrase can pick up the open D and A under the fade around 167.70.

## Reproduction

Run `uv run --offline tools/march-score.py` with the project dependencies cached, FFmpeg on the path and the puzzle version of `working/february/score.wav` in place. The script writes a 24-bit master to `working/march/score.wav` and a browser AAC to `public/march/score.m4a`. Both run 169 seconds at 48 kHz in stereo. All instruments, contacts, water and room reflections are synthesized locally.
