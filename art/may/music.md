# May score and sound cues

May runs from 238 to 327 seconds. The table uses seconds from the first May frame. Add 238 for the film clock. Levels are integrated LUFS for each passage of the AAC.

| May | Scene | Cues | LUFS |
| --- | --- | --- | ---: |
| 0–9 | Paper | A sheet slides at 1.05. The dots sound D, A, B, F♯ and E at 2.50, 3.05, 3.60, 4.15 and 4.70. | −21.7 |
| 9–19 | Kenya ledger | A low clarinet carries the opening melody. Four stamps land at 13.00, 13.46, 13.92 and 14.38. | −21.5 |
| 19–27 | Colossus | Rows switch on at 19.75, 21.25, 22.75 and 24.25. The orchestra resolves at 25.75. | −15.4 |
| 27–38 | Windmill | January’s melody returns at 27.08. The 13 keys of “Make it snow.” sound every 0.15 s from 29.00 to 30.80. Enter lands at 31.15. Snow swirls from 31.50 to 35.00. | −19.4 |
| 38–52 | Unit distance | The compass touches at 40.36 and 41.38. Seven strings pluck every 0.26 s from 44.40 through 45.96. Pins move from 47.20 to 49.45. Two more links ring at 49.50 and 49.82. | −20.2 |
| 52–59 | Point field | The violins stretch the five ink notes across the sky. | −14.6 |
| 59–69 | Glasswing | April’s A, D, E and F♯ return at 59.13. Four waves of glass harmonics cross the hall from 62 to 66. | −17.1 |
| 69–76 | Business page | Newsprint rustles at 69.18 over low strings and piano. | −20.6 |
| 76–89 | Claude Code | Five groups of gliders pass from 79.20 to 85.70. The book closes once at 86.75. Piano and flute resolve to D. | −15.5 |

## Checks

- Both files run 327.000 s in 48 kHz stereo. The WAV matches April sample for sample until 236.723 s, inside the release of its final chord. The April source, master and AAC hashes stayed unchanged.
- The full AAC measures −17.9 LUFS and −2.0 dBTP. May alone measures −17.9 LUFS and −3.5 dBTP. Only the last 0.205 s fall below −50 dB for at least 100 ms.
- The five dots, four stamps, four rows and nine link starts match `src/may/timing.ts`. All 14 pitched dot and link attacks measured within 2.2 Hz of their intended notes.
- Chromium and WebKit offline decoding matched the reference at all eight 48 kHz checks, including the last April underline and the book closing. WebKit reports 326.977 s of media and decodes 327.019 s including padding. Keep the film clock at 327 s.
- June can enter around 325.65 s under the flute’s D5 and the lower D and A.

To reproduce locally, use `uv run --offline tools/may-score.py` with FFmpeg, the cached Python packages and `working/april/score.wav`.
