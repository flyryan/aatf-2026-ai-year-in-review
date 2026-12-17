# January music cues

All times are seconds from the first frame of the opening. The master retains the approved audio through 50.30. Room tone enters at 50.32 and low strings join the title chord at 50.34. The original keeps ringing for its full 52 seconds.

| Time | What to listen for |
| --- | --- |
| 52.03–52.84 | A page turns from right to left and lands on the desk. |
| 52.90 | Six short bars in 3/4 introduce the proof. |
| 55.25–56.32 | Five pitched ticks and a high D mark the check. |
| 57.40–58.50 | A second sheet folds across the first. |
| 60.59 | Two pencil strokes make the mark. |
| 62.80–68.93 | The strings divide each bar into six, nine and twelve notes. Air enters at 63.28 as the first plane leaves the book. |
| 69.10, 69.50, 70.66 | A soft tap and a puff of air mark each landing. The last chime brings the windmill sketch forward. |
| 72.00–82.00 | Four bars accompany the windmill. The octave lifts as the color comes in. |
| 81.03–82.62 | The last wave recedes into a low rush of air. |
| 82.03–85.50, 87.95–90.94 | Wheel cleats and gravel follow two separate drives. |
| 87.39–87.45 | The waypoint lands with a tap, a metal ring and a D. |
| 90.54–92.00 | A rolled D chord and a final A ring out. |

## The windmill theme

The opening's five terminal notes return in the piano one octave down, D4 E4 F♯4 A4 D5. The flute doubles them at the original pitch. The last D arrives just ahead of the next bar at 74.344. Keep that early arrival when the windmill returns.

| Bar | Downbeat | Chord | Lead notes |
| --- | --- | --- | --- |
| 1 | 72.000 | Dadd9 | D4 E4 F♯4 A4 D5 |
| 2 | 74.500 | G | B4 A4 F♯4 B4 E5 |
| 3 | 77.000 | A/C♯ | C♯5 A4 F♯4 E4 |
| 4 | 79.500 | Em7, then A7 at 80.750 | D4 E4 G4 F♯4 E4 |

The four bars span 16 quarter notes in 4/4 at 96 bpm. For a reprise of length T seconds use 960/T bpm. The lead and bass are in `MILL_LINE` and `MILL_BASS` in `tools/january-score.py`. Each entry gives a zero-based beat, MIDI pitch and duration in beats. `mill(orchestral=False)` gives the piano and bass reduction heard in `working/qa/january/music/motif.wav`. Leave room after beat 16 for the release and let the E resolve onto D in the next scene.

## Reproduction

Run `uv run --offline tools/january-score.py` from the repository root with the project dependencies cached and the opening WAV in place. This rebuilds the complete 92-second WAV and browser AAC. All music and sounds, including the seaside and rover, are synthesized for the film. The render and audio checks are recorded in `working/qa/january/music/revision.log`.
