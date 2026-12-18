# June score and sound cues

June runs from 6:14 to 7:34. The station bell takes the five notes from the opening’s terminal windows, D, E, F♯, A and D. The bass accelerates from 86 to 120 beats per minute. At cruising speed, the wheels cross four rail joints per second. The sewing machine picks up that rhythm at the end of June.

The table uses seconds from the first June frame. Add 374 to get the film time. The last column gives integrated loudness for each passage of the AAC.

| June | Scene | Cues | LUFS |
| --- | --- | --- | ---: |
| 0–11 | Fable 5 | A harp and bell sound at 2.10. The signal turns green at 3.60. The motor starts at 4.30 and reaches full speed at 7.77. | −17.5 |
| 11–24 | Sony Ace | The board flips from 11.75 to 12.56 and 17.82 to 18.80. Paddle hits at 13.80 and 14.62 lead to table bounces at 14.20 and 15.03. Air sweeps over the roof from 22.60 to 24.02. | −17.8 |
| 24–35 | Fable and Mythos | The signal turns red at 25.54. The train brakes from 25.70 to 28.80. A soft electric piano keeps time under the steam. A rising harp enters the lens at 33.80. | −19.7 |
| 35–48 | First Proof | The notes on each side of the heat waves drift into tune at 39.80 and 43.24. The three reviewers sound D, F♯ and A at 45.03, 45.34 and 45.65. | −16.4 |
| 48–58 | Lab yields | Five drops rise in pitch from 50.42 to 51.90. Seven more follow from 53.49 to 55.40. A single high D rings at 55.60. | −17.2 |
| 58–68 | Chromosome 22 | The left and right melodies meet on a single piano note at 60.44. When the doctors confirm the finding at 64.30, the piano answers an octave lower, joined by clarinet and strings. | −20.4 |
| 68–80 | Sewing machine | The pedal starts 24 stitches at 69.80. The recording light flashes at 73.06. The pedal releases at 75.80. The five station notes follow the curve of the seam at 77.30, 77.59, 77.86, 78.09 and 78.33. | −19.1 |

The rail joints follow the speed curves in `src/june/timing.ts`. Each stitch takes 0.25 s. The crank reaches the top on the beat. The needle reaches its lowest point 0.125 s later. The fabric starts moving at 0.183 s.

July can enter around 452.70 s, after the last harp attack and under the flute’s D5 and sustained A.

## Mix checks

- The 48 kHz stereo WAV and AAC each run 454.000 s. The 24-bit WAV matches May sample for sample through 372.70 s, where the first strings join May’s flute.
- The full AAC measures −18.0 LUFS and −2.0 dBTP. June alone measures −18.0 LUFS and −3.3 dBTP. Only the last 0.236 s of the fade stay below −50 dB for at least 100 ms.
- The AAC averages 193 kb/s. June’s left and right channels differ by 0.07 dB RMS. The largest level change on folding a passage to mono is 1.05 dB.
- All 110 tested sound starts match their intended sample. Chromium and the Mac’s WebKit both decoded 454 s at 44.1 and 48 kHz. The 48 kHz audio matched the reference timing at all 41 checkpoints.

To reproduce locally, run `uv run --offline tools/june-score.py` with FFmpeg, the cached Python packages and `working/may/score.wav`.
