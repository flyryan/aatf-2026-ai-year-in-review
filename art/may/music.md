# May score and sound cues

May runs from 238 to 331 seconds. The table uses seconds from the first May frame. Add 238 for the film clock. Levels are integrated LUFS for each passage of the AAC.

| May | Scene | Cues | LUFS |
| --- | --- | --- | ---: |
| 0–9 | Paper | A sheet slides at 1.05. The dots sound D, A, B, F♯ and E at 2.50, 3.05, 3.60, 4.15 and 4.70. | −21.7 |
| 9–19 | Ai2 | Two small motors draw closer from 10.64 to 11.94. Both grippers pinch at 12.00. The towel lifts at 12.34 and lands at 15.94. The grippers release at 16.23. Both arms pull back from 16.48 to 17.78. | −20.9 |
| 19–27 | Colossus | Rows switch on at 19.75, 21.25, 22.75 and 24.25. The orchestra resolves at 25.75. | −15.4 |
| 27–38 | Windmill | January’s melody returns at 27.08. The 13 keys of “Make it snow.” sound from 28.58 to 30.66. Enter lands at 31.15. Snow swirls from 31.50 to 35.00. | −19.4 |
| 38–52 | Unit distance | The compass touches at 40.36 and 41.38. Seven strings pluck every 0.26 s from 44.40 through 45.96. Pins move from 47.20 to 49.45. Two more links ring at 49.50 and 49.82. | −20.2 |
| 52–63 | Point field | The violins stretch the five ink notes across the sky. The piano resolves to D at 58.98. The strings hold the chord under two quiet flute notes. | −16.0 |
| 63–73 | Glasswing | Strings enter at 62.56. April’s A, D, E and F♯ return at 63.13. Four waves of glass harmonics cross the hall from 66 to 70. | −17.1 |
| 73–80 | Business page | Newsprint rustles at 73.18 over low strings and piano. | −20.6 |
| 80–93 | Claude Code | Five groups of gliders pass from 83.20 to 89.70. The book closes once at 90.75. Piano and flute resolve to D. | −15.5 |

The key strikes in seconds from the windmill cut are 1.58, 1.75, 1.90, 2.04, 2.24, 2.42, 2.56, 2.72, 2.95, 3.09, 3.25, 3.39 and 3.66. Enter follows at 4.15.

## Checks

- Both files run 331.000 s in 48 kHz stereo. The WAV matches April sample for sample until 236.723 s. All 23 seconds from 308 to 331 match the previous master from 304 to 327.
- The full AAC measures −17.9 LUFS and −2.0 dBTP. May alone measures −17.9 LUFS and −3.5 dBTP. The four seconds after 297 measure −20.9 LUFS. Only the final 0.213 s fall below −50 dB for at least 100 ms.
- The two grippers close and release in pairs. There is one cloth landing. All 14 keyboard strikes and nine link starts match their scheduled times. The dots and links measured within 2.2 Hz of their intended notes.
- Chromium and WebKit offline decoding matched the reference at all 16 checkpoints in 48 kHz stereo. WebKit reports 330.977 s of media and decodes 331.008 s including padding. Keep the film clock at 331 s.
- June can enter around 329.65 s under the flute’s D5 and the lower D and A.

To reproduce locally, use `uv run --offline tools/may-score.py` with FFmpeg, the cached Python packages and `working/april/score.wav`.
