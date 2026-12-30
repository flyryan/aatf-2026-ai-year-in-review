# July score

The five notes that opened the terminal windows return as the Fable train leaves the station. Piano and harp play **D, E, F♯, A, D**. As the team traces the intrusion, the same phrase has climbed an octave. The harp and violins play between each other’s notes. The 82-second chapter starts at 132 beats per minute. The last five bars stretch slightly as the camera moves into the marble.

The [lead sheet](July.abc) gives the melody and chords for the original 44 bars. The recorded score adds four beats over D before returning to E minor. The [orchestration](../../tools/july-orchestra.py) assigns the parts, shapes each phrase and places the players in the same room as the earlier chapters.

| Time in July | Music and sound |
| --- | --- |
| 0:00 | The harp picks up June’s last piano chord. The signal rings on beat four and the train pulls away on the next downbeat. |
| 0:04 | The violins start plucking between the notes of the harp. |
| 0:07 | The cellos take over the rhythm of the train. Each row clicks into place on the scoreboard. |
| 0:14 | Five kicks sound two beats apart. The crowd cheers as the shot crosses the line at 19.42 seconds. |
| 0:20 | Three currents of air follow the spirals above the stadium. A chime rings as the spark flares at 25.55 seconds. |
| 0:28 | The melody falls to piano and low strings. The pane breaks at 30.5 seconds. Shards scatter across the marble. The wheel spins at 32.46, the bolts withdraw at 32.95 and the heavy door comes to rest at 34.23. The sound follows the camera to the investigator’s desk. |
| 0:36 | Keystrokes follow the investigator’s question. A low, descending sound marks each refusal. A switch clicks as the team starts GLM-5.2 locally. |
| 0:43 | Eight chimes trace the events in the log. The opening melody returns an octave higher, with a French horn underneath. |
| 0:50 | As Moonshot releases Kimi K3, the globe picks up the chimes at twice the pace. Eight lights travel around its brass rim. After the last panel lights up at 53.18, the sound of rushing air follows each beam out. The finished grid stands in this light until the window opens at 55.64. |
| 0:57.5 | Paper rustles from 56.0. A pen moves across six rows of signatures from 58.92, then draws the underline in one pass at 61.5. |
| 1:04 | The chip hums along the original route, then the shortcut. A wave of chimes follows the lights across the rooftops. |
| 1:11 | The marble starts where March left it. Four turns and three rolls carry it to the top row at 78.38 seconds. The camera goes through the glass to the viaduct. On its near end, on the left, the train lets off steam at 79.45 and pulls away. August picks up the same recording as it crosses. |

## Rebuild the recording

Start with FFmpeg, Python, uv and the lossless June master in `working/june/score.wav`. The first command downloads and checks the recorded notes against pinned Git objects. The second renders the orchestra, effects and complete soundtrack. Once the recordings and Python dependencies are cached, both commands can run offline.

```sh
python3 -B tools/july-samples.py
uv run tools/july-mix.py --master
```

The second command also replaces `public/july/score.m4a`, the finished sound, with an [earlier mix](../../docs/releases.md#the-finished-sound). `git restore public/july/score.m4a` brings it back.

The recording uses the [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) instruments, [June’s railway recordings](../june/music.md#railway-recordings) and [23 short sound excerpts](foley/README.md). The [effects mix](../../tools/july-foley.py) follows the picture independently of the orchestra. The browser plays one finished soundtrack.

The separate music and effects files in `working/july/mix` start at the first frame of July. `bridge.wav` holds the two seconds that overlap June. The mix leaves the earlier film unchanged through 8:16.70.

The browser and mixer share [the terminal timings and the globe’s musical cues](armillary.json). The notes begin on beat 98, one per beat. Starting on beat 113½, the panels light up every half beat. Starting on beat 117½, the beams leave every quarter beat.

The mix checks 59 cues against the orchestra in mono between 220 Hz and 7 kHz. The export also checks duration, silence, mono playback and true peaks in both the lossless master and the AAC. The 48 kHz stereo AAC measures −17.8 LUFS and −1.9 dBTP across the full 9:40. July measures −17.8 LUFS and −2.8 dBTP.

## Carry the theme forward

Keep one part audible across each change of scene. Try giving the rushing figure to the woodwinds when the planes reach the forecast map in August. Save the widest register and the longest uninterrupted rise for the science stories later in the year. Leave room for the sound of the notebook opening at the end.
