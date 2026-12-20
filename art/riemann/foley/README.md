# November at the observatory

[Tomorrow](../Tomorrow.abc) provides 79 bars. Five new bars of strings,
harp and piano accompany the interview in the 160-second film. The
[conductor](../../../tools/riemann-score.py) keeps the orchestra on the
same clock as the camera. The [mix](../../../tools/riemann-mix.py) reads
[events from the animation](../../../tools/riemann-cues.mjs) at build time.
Only the mastered stereo track ships with the player.

| Time | What to listen for |
| --- | --- |
| 0:00–0:16 | Open water and rain beyond the pub. Conversations come into focus as the camera passes through the window. Joseph Sardin’s electric switch from the July recordings cuts the room and orchestra at 15.46. A low hum follows the scan line into darkness. |
| 0:16–0:34 | Two seconds of black in complete silence. The Twitter chirp introduces Armstrong’s post. The room goes quiet again. A low swell follows the ink turning white and fades before the credit. A low resonance returns under the camera move. |
| 0:34–0:49 | A single D, then converging brass rails. The shutters meet. The light escapes and each year sounds in its own position on the dial. |
| 0:49–0:59 | The brass recedes. Terence Tao speaks at 0:50 in the original [Numberphile recording](../numberphile.json). The interview keeps its pauses and its room tone. |
| 0:59–1:08 | The orchestra plays alone under the estimate. A bead hitting wood and the contacts of a switch make the 56 clicks. Cello and harp play backwards into each change of unit. At 1:05.30 a key and a steel drawer land together as the dial locks on 36. A soft D6 rings above the catch. Fragments of wind chimes follow the brightest sparks left and right as they clear the rim. |
| 1:08–1:25 | Two different wing strokes made of paper, cloth and the sound of real wings. The model planets turn as the first trail reaches the spire. The wings recede with distance. The last trace of each bird is in the eye. |
| 1:25–1:31 | A hollow glass sphere breaks at 1:27.70. Pieces pass on both sides. |
| 1:31–1:54 | All 175,187 lights excite resonators when they appear and on both passes of the verification wave. Height and colour determine pitch, lateral position determines balance. |
| 1:54–2:01 | Wordless choir. Light sweeps through the six letters. The rose window opens. |
| 2:01–2:09 | The lit numbers play the melody on real harp and glockenspiel. The first four notes come from bar one. The gaps between the primes set the rhythm. |
| 2:09–2:20 | Harp notes land on the same side as each of six towers just as they light up. Three more bridges send light to six more towers. All twelve answer together as the key changes. |
| 2:20–2:35 | The three arches cast moving echoes over the river. Listen for the near glider on the right as the clouds clear. |
| 2:35–2:40 | High glass notes rise through the lines on Skunky’s back. A harp answers at his elbow. The spark leaves his paw, reaches the bow, then races up the spire through three rings. The last chord spreads out with the halo. |

## Twitter notification

`tweet.flac` is the chirp from [Sound Wala’s Twitter Notifications](https://www.youtube.com/watch?v=b8HbliNN3Gw), 0.416–0.940 s. The source has two identical channels. One channel was saved at its original 48 kHz sample rate, with the leading and trailing silence trimmed. The mix places it in the centre at 0:18.028, with only a level adjustment.

## Interview source

[Terence Tao spoke to Numberphile](https://www.youtube.com/watch?v=bAnwMdfcMVw&t=1045s) in an interview published on October 15, 2026. The picture and `numberphile.flac` come from the same passage, 17:25.68–17:34.64. The excerpt plays from 0:50 to 0:58.96 in the film. Its credit stays beneath the dial.


The [cut list](../numberphile.json) sets the in-point, frame count and position in the scene. To recreate the excerpt from a local 1080p25 copy of the original video, run `node tools/riemann-interview.mjs /path/to/interview.mp4`. For a partial copy, append its starting time in seconds. The converter keeps the full height in a fixed square crop, writes 224 silent frames for the player, saves a poster for reduced motion and sends the matching voice to the master. Keep both the name and the dated Numberphile credit on screen.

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
