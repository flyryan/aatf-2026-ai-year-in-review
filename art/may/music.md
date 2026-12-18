# May score and sound cues

May runs from 238 to 374 seconds. Add 238 to each cue below for the film clock. The last column gives integrated loudness for each passage of the AAC.

| May | Scene | Cues | LUFS |
| --- | --- | --- | ---: |
| 0–9 | Paper | A sheet slides at 1.05. The dots sound D, A, B, F♯ and E at 2.50, 3.05, 3.60, 4.15 and 4.70. | −21.7 |
| 9–19 | Ai2 | Two small motors draw closer from 10.64 to 11.94. Both grippers pinch at 12.00. The towel lifts at 12.34 and lands at 15.94. The grippers release at 16.23. Both arms pull back from 16.48 to 17.78. | −20.9 |
| 19–27 | Colossus | Rows switch on at 19.75, 21.25, 22.75 and 24.25. The orchestra resolves at 25.75. | −15.4 |
| 27–38 | Newswire | The printer strikes Google’s report at 28.40. A lighter carriage starts the Daybreak report at 33.00. The harp answers with five rising notes, A, E, F♯, B and D. | −19.7 |
| 38–49 | Model power plant | The clarinet recalls April’s Glasswing melody. Three lamps sound D, F♯ and A at 44.10, 44.77 and 45.44. The notes ring together. | −21.1 |
| 49–60 | Google’s 93 agents | Five electronic notes from the opening paper grow into 93 as four rows add 10, 18, 26 and 34 voices. The five Daybreak notes form the startup chord at 56.40. | −18.8 |
| 60–71 | Windmill | January’s melody returns at 60.08. The 13 keys of “Make it snow.” sound from 61.58 to 63.66. Enter lands at 64.15. Snow swirls from 64.50 to 68.00. | −19.4 |
| 71–85 | Unit distance | The compass touches at 73.36 and 74.38. Seven strings pluck every 0.26 s from 77.40 through 78.96. Pins move from 80.20 to 82.45. Two more links ring at 82.50 and 82.82. | −20.2 |
| 85–96 | Point field | The violins stretch the five ink notes across the sky. The piano resolves to D at 91.98. The strings hold the chord under two quiet flute notes. | −16.0 |
| 96–106 | AlphaProof Nexus | 353 quiet bowed notes blend into a chord. The nine gold lights sound two octaves of rising notes. A separate cascade of 44 chimes crosses the stereo field as the strings and horn slow the five ink notes down. | −16.0 |
| 106–116 | Glasswing | Strings enter at 105.56. April’s A, D, E and F♯ return at 106.13. Four waves of glass harmonics cross the hall from 109 to 113. | −17.1 |
| 116–123 | Business page | Newsprint rustles at 116.18 over low strings and piano. | −20.6 |
| 123–136 | Claude Code and Bun | Five groups of gliders pass from 126.20 to 132.70. The book closes once at 133.75. Piano and flute resolve to D. | −15.5 |

The key strikes in seconds from the windmill cut are 1.58, 1.75, 1.90, 2.04, 2.24, 2.42, 2.56, 2.72, 2.95, 3.09, 3.25, 3.39 and 3.66. Enter follows at 4.15.

The nine gold notes rise from D4 to D6 at 98.65, 99.22, 99.72, 100.15, 100.52, 100.84, 101.12, 101.37 and 101.60 seconds from the start of May.

## Checks

- The 24-bit WAV and AAC both run 374.000 s in 48 kHz stereo. The WAV matches the previous 331 s master through 265 s. Its final 25 seconds also match the old ending sample for sample.
- All 1,990 existing sounds kept their original waveforms and lengths. The windmill through the point field moved 33 s later. Glasswing through the book moved 43 s later.
- The full AAC measures −18.0 LUFS and −2.0 dBTP. May alone measures −18.1 LUFS and −3.5 dBTP. The four seconds of reading time from 330 to 334 measure −20.9 LUFS. Only the final 0.205 s fall below −50 dB for at least 100 ms.
- All 14 keyboard strikes and nine link starts match their scheduled times. The notes for the dots, lamps, links and gold lights measured within 2.2 Hz of their intended pitches.
- Chromium and WebKit matched the 48 kHz reference with zero offset at all 32 checkpoints. WebKit reports 373.977 s of media and decodes 374.016 s including padding. Keep the film clock at 374 s.
- June can enter around 372.65 s under the flute’s D5 and the lower D and A.

To reproduce locally, use `uv run --offline tools/may-score.py` with FFmpeg, the cached Python packages and `working/april/score.wav`.
