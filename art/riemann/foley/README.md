# November at the observatory

[Tomorrow](../Tomorrow.abc) carries into [nine more bars](../Question.abc)
at the observatory. The orchestra rests after the final chord through the
announcement, then returns at the footnote and plays through the end
of the 166-second film. The
[conductor](../../../tools/riemann-score.py) keeps the orchestra on the
same clock as the camera. The [mix](../../../tools/riemann-mix.py) reads
[events from the animation](../../../tools/riemann-cues.mjs) at build time.
Only the mastered stereo track ships with the player.

| Time | What to listen for |
| --- | --- |
| 0:00–0:10 | Rain beyond the pub gives way to conversation. A rising sound follows the circle on Thorne’s coaster. |
| 0:10–0:19 | As the coaster gives way to the blue shutters, the violins and violas carry the tune in long bows. The piano keeps the quick notes. The cellos lead into the interview at 172 beats per minute. |
| 0:19–0:29 | The melody slows over the moving cellos and violas, leaving the centre clear for Terence Tao. The strings swell in the pause after “Who knows?” Joseph Sardin’s electric switch snaps at 0:28.46. The TV hum fades with the scan line. |
| 0:29–0:34 | The picture holds on black for two seconds. Only the hall’s reflections remain. Listen for a quiet beat before “36 days later…” appears at 0:31. Let the last reflections die away under the words. |
| 0:34–0:50 | The Twitter chirp introduces Armstrong’s post. A low swell follows the ink turning white and fades before the credit. A low resonance returns under the camera move. |
| 0:50–1:06 | A single D, then converging brass rails. The shutters meet. The light escapes and each year sounds in its own position on the dial. |
| 1:06–1:14 | Harp follows the start of each path. The air moves with each point of light. The cymbal swells until the two meet at 1:11.30. A key and a steel drawer land together. A soft D6 rings above the catch. Fragments of wind chimes follow the brightest sparks as they clear the rim. |
| 1:14–1:31 | Two different wing strokes made of paper, cloth and the sound of real wings. The model planets turn as the first trail reaches the spire. The wings recede with distance. The last trace of each bird is in the eye. |
| 1:31–1:37 | A hollow glass sphere breaks at 1:33.70. Pieces pass on both sides. |
| 1:37–2:00 | All 175,187 lights excite resonators when they appear and on both passes of the verification wave. Height and colour determine pitch, lateral position determines balance. |
| 2:00–2:07 | Wordless choir. Light sweeps through the six letters. The rose window opens. |
| 2:07–2:15 | The lit numbers play the melody on real harp and glockenspiel. The first four notes come from bar one. The gaps between the primes set the rhythm. |
| 2:15–2:26 | Harp notes land on the same side as each of six towers just as they light up. Three more bridges send light to six more towers. All twelve answer together as the key changes. |
| 2:26–2:41 | The three arches cast moving echoes over the river. Listen for the near glider on the right as the clouds clear. |
| 2:41–2:46 | High glass notes rise through the lines on Skunky’s back. A harp answers at his elbow. The spark leaves his paw, reaches the bow, then races up the spire through three rings. The last chord spreads out with the halo. |

## Twitter notification

`tweet.flac` is the chirp from [Sound Wala’s Twitter Notifications](https://www.youtube.com/watch?v=b8HbliNN3Gw), 0.416–0.940 s. The source has two identical channels. One channel was saved at its original 48 kHz sample rate, with the leading and trailing silence trimmed. The mix places it in the centre at 0:34.028, with only a level adjustment.

## Interview source

[Terence Tao spoke to Numberphile](https://www.youtube.com/watch?v=bAnwMdfcMVw&t=1045s) in an interview published on October 15, 2026. The picture and `numberphile.flac` come from the same passage, 17:25.68–17:34.64. The excerpt plays from 0:19.20 to 0:28.16 in the film. Its credit stays beneath the glass.


The [cut list](../numberphile.json) sets the in-point and frame count. The [edit](../edit.json) sets the position in the scene. To recreate the excerpt from a local 1080p25 copy of the original video, run `node tools/riemann-interview.mjs /path/to/interview.mp4`. For a partial copy, append its starting time in seconds. The converter keeps the full height in a fixed square crop, writes 224 silent frames for the player, saves a poster for reduced motion and sends the matching voice to the master. Keep both the name and the dated Numberphile credit on screen.

## Sound effects recordings

These stereo excerpts were trimmed at their original speed and
transcoded to 48 kHz FLAC. All three were released under
[CC0](https://creativecommons.org/publicdomain/zero/1.0/).

| File | Recording | Source interval |
| --- | --- | --- |
| `rain.flac` | [Gentle Rain from Window by YostPeter](https://freesound.org/people/YostPeter/sounds/523405/) | [HQ MP3](https://cdn.freesound.org/previews/523/523405_8448725-hq.mp3), 5.000 to 17.000 seconds |
| `pub.flac` | [Very Busy Bar by richwise](https://freesound.org/people/richwise/sounds/497421/) | [HQ MP3](https://cdn.freesound.org/previews/497/497421_1481531-hq.mp3), 4.500 to 17.500 seconds |
| `dove.flac` | [Pigeon, Flies Away, Flapping Wings by Kinoton](https://freesound.org/people/Kinoton/sounds/689998/) | [HQ MP3](https://cdn.freesound.org/previews/689/689998_2247456-hq.mp3), first 1.890 seconds, −3 dB for headroom |

Glass, paper, brass, water and fabric use the recordings credited in
[July](../../july/foley/README.md), [September](../../september/foley/README.md)
and [October](../../october/foley/README.md). The rest is performed in the
mixer with resonant filters, oscillators and noise.

The orchestra combines [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE)
and [Big Rusty Drums](https://shop.karoryfer.com/pages/free-big-rusty-drums).
Choir samples derived from [VocalSet](https://doi.org/10.5281/zenodo.1442513)
(Wilkins, Seetharaman, Wahl, Pardo 2018),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) via
[epic-choir by thepok](https://github.com/thepok/epic-choir). The recordings
were retuned, layered and sequenced for this performance. Carry
[the credit](../credit.txt) and the Sources entry into any longer cut.
