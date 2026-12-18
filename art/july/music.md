# July score

The five notes that opened the terminal windows return as the Fable train leaves the station. Piano and harp play **D, E, F♯, A, D**. By the time the globe turns, the same phrase has climbed an octave. The harp and violins play between each other’s notes. The pulse stays at 132 beats per minute throughout the 80 seconds.

The [lead sheet](July.abc) gives the melody and chords for all 44 bars. The [orchestration](../../tools/july-orchestra.py) assigns the parts, shapes each phrase and places the players in the same room as the earlier chapters.

| Time in July | Music and sound |
| --- | --- |
| 0:00 | The harp picks up June’s last piano chord. The signal rings on beat four and the train pulls away on the next downbeat. |
| 0:04 | The violins start plucking between the notes of the harp. |
| 0:07 | The cellos take over the rhythm of the train. Each row clicks into place on the scoreboard. |
| 0:14 | The five kicks move across the stereo field, two beats apart. The flute rises over the strings as the camera climbs above the stadium. |
| 0:28 | The high melody drops out as the vault closes. The piano and low strings keep time. The violins return as the investigation unfolds. |
| 0:43 | The opening melody returns an octave higher. The French horn joins beneath it. |
| 0:56 | The pen and paper come forward. The piano and cellos play a quieter version of the same phrase under the letter. |
| 1:04 | The high strings return over the chip. Overlapping eighth notes become a continuous line of sixteenths. |
| 1:11 | Two wooden taps mark the bridge puzzle. The whole orchestra carries the paper planes across the valley and lands on D. |

## Rebuild the recording

Start with FFmpeg, Python, uv and the lossless June master in `working/june/score.wav`. The first command downloads and checks the recorded notes against pinned Git objects. The second renders the orchestra, effects and complete soundtrack. Once the recordings and Python dependencies are cached, both commands can run offline.

```sh
python3 -B tools/july-samples.py
uv run tools/july-mix.py --master
```

The recording uses the [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) instruments and [June’s railway recordings](../june/music.md#railway-recordings). The browser plays the finished mix. The instrument library and music models stay off the site.

The separate music and effects files in `working/july/mix` start at the first frame of July. `bridge.wav` holds the two seconds that overlap June. The mix leaves the earlier film unchanged through 8:16.70. The export checks duration, silence, mono playback and true peaks in both the lossless master and the AAC. The 48 kHz stereo AAC measures −18.0 LUFS and −2.0 dBTP across the full 9:38. July measures −17.7 LUFS and −2.9 dBTP.

## Carry the theme forward

Keep one part audible across each change of scene. Try giving the rushing figure to the woodwinds when the planes reach the forecast map in August. Save the widest register and the longest uninterrupted rise for the science stories later in the year. Leave room for the sound of the notebook opening at the end.
