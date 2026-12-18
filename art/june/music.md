# June score and sound cues

June runs from 6:14 to 7:46. The station bell takes the five notes from the opening’s terminal windows, D, E, F♯, A and D. The bass accelerates from 86 to 120 beats per minute. At cruising speed, the wheels cross four rail joints per second. The sewing machine later runs at four stitches per second. Its scene has no musical accompaniment.

The table uses seconds from the first June frame. Add 374 to get the film time. The last column gives integrated loudness for each passage of the AAC.

| June | Scene | Cues | LUFS |
| --- | --- | --- | ---: |
| 0–11 | Fable 5 | A harp and bell sound at 2.10. The signal turns green at 3.60. The motor starts at 4.30 and reaches full speed at 7.77. | −17.5 |
| 11–24 | Sony Ace | The board flips from 11.75 to 12.56 and 17.82 to 18.80. Paddle hits at 13.80 and 14.62 lead to table bounces at 14.20 and 15.03. Air sweeps over the roof from 22.60 to 24.02. | −17.8 |
| 24–35 | Fable and Mythos | The signal turns red at 25.54. The train brakes from 25.70 to 28.80. A low, unresolved chord holds under the steam. The upper melody returns in the proof scene. | −20.9 |
| 35–48 | First Proof | The notes on each side of the heat waves drift into tune at 39.80 and 43.24. The three reviewers sound D, F♯ and A at 45.03, 45.34 and 45.65. | −16.4 |
| 48–58 | Lab yields | Five drops rise in pitch from 50.42 to 51.90. Seven more follow from 53.49 to 55.40. A single high D rings at 55.60. | −17.2 |
| 58–68 | Chromosome 22 | The left and right melodies meet on a single piano note at 60.44. When the doctors confirm the finding at 64.30, the piano answers an octave lower, joined by clarinet and strings. The score fades out by 68.00. | −20.8 |
| 68–80 | Sewing machine | The worker draws cloth across the table. The pedal starts 24 stitches at 69.80. The camera clicks at 73.06. After the pedal releases at 75.80, only the cloth and the room remain. | −25.4 |
| 80–82 | Window | Rain carries the camera past the skyline. The strings return at 80.38 after the last view of the factory. A low piano note follows at 80.52. The desk lamp switches on at 81.34. | −23.6 |
| 82–92 | IBM chip | The first trace lights at 84.25. Pulses spread from 86.50 to 89.50. The five station notes return and resolve at 90.25. | −17.8 |

The rail joints follow the speed curves in `src/june/timing.ts`. Each stitch takes 0.25 s. The crank reaches the top on the beat. The needle reaches its lowest point 0.125 s later. The fabric starts moving at 0.183 s.

July can enter around 464.70 s, under the flute’s D5 and sustained A.

## Mix checks

- The 48 kHz stereo WAV and AAC each run 466.000 s. The 24-bit WAV matches May through 372.70 s. The original June gain stays at +4.8 dB.
- The full AAC measures −18.1 LUFS and −2.0 dBTP. June alone measures −18.5 LUFS and −3.3 dBTP. The left and right channels differ by 0.16 dB RMS.
- From 442 to 453 s the master matches the isolated workroom recording within 24-bit rounding. The sound of rain enters at 453.06 as the window comes into view.
- Chromium and WebKit both decoded the full film at 44.1 and 48 kHz. All 64 timing checkpoints in the 48 kHz track matched the reference with zero offset.

Run `uv run --offline tools/june-score.py` with FFmpeg, the cached Python packages and `working/may/score.wav`. An optional prior June WAV argument preserves the exact 24-bit rounding of the unchanged passages from 372 to 398 s and 409 to 440 s. The script checks each retained sample against the new render.
