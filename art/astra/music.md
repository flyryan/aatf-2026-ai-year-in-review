# The City That Answered

[The lead sheet](City.abc) is in concert pitch. One bar of four at 150 beats per minute takes 1.6 seconds. The 36 bars in the film take **57.6 seconds**. Two more carry the melody through the cut to the scanner. The music never changes speed.

The three taps in the first bar move from the pencil to the kettledrums. The five notes of the film's theme, D E F♯ A D, move from wood and glass into the city. They come back in a whale call three octaves below the glass. It takes twice as long to sing them. The violins play the notes in reverse above the whale. When the last drop gets back to Skunky the original rhythm fits in the glass again.

The express plays a second rhythm. Its drivers have a circumference of 4.8 metres. At 16 metres per second, each wheel turns once in 0.3 seconds. Four puffs of steam fit into three beats. Every wheelset hits the rail joints every 6.4 metres, exactly once per beat. The same dimensions drive the animation and the recordings.

There is also a 37-bar repeat print for playing on its own. Its projector stops on the first image of Skunky. The string players release the B minor seventh at the end of bar 37. The bow changes that lead into the opening D major and the previous bar's reverb both cross the edit. The ordinary 36-bar insert keeps the projector running.

## Recording

Start from the repository root, with the npm dependencies installed and FFmpeg, Python, Node and uv available. Reuse the instrument recordings from the previous chapters. The first four scripts verify cached recordings and fetch any missing files. The rest of the recording process writes into `working/december/astra/audio/`. The last mix also writes the AAC soundtrack to `public/astra/score.m4a`.

```sh
python3 -B tools/july-samples.py
python3 -B tools/riemann-samples.py
python3 -B tools/october-samples.py
python3 -B tools/astra/samples.py
for part in room carillon viaduct rail tide skylight voice projector concert mix
do
  uv run --python 3.10 "tools/astra/$part.py" || exit 1
done
uv run --python 3.10 tools/astra/loop.py
for test in tools/astra/check_*.py
do
  uv run --python 3.10 "$test" || exit 1
done
```

The [cue sheet](pulse.json) locates every contact in sixteenths. One step is six frames in the 60 fps print or 4,800 samples at 48 kHz. [Listen from the camera](../../tools/astra/listener.mjs) for the bells, the headlight, the wheel joints, the 24 keys, the 32 harp strings, the five currents, the flippers, the spires and the stars. The film stock drives a 24 Hz projector recording at 20 perforations per second.

| Print | Contents |
| --- | --- |
| `City.wav` | Stereo 48 kHz float master of the 36 bars. Short fades at the very ends protect standalone playback. |
| `Concert.wav` | Same balance without the fades. Start the shot 1.6 seconds into this file. Leave it at 59.2. The last 3.2 seconds carry into microfilm. |
| `Orchestra.wav` and `Production.wav` | Separate music and on-screen sound with the same handles, before the final level adjustment. |
| `Projector-handle.wav` | One extra bar of the same perforations, with the reels already at speed. Included in `Production.wav`. |

## Credits

* Orchestral instruments from [Versilian Studios Chamber Orchestra 2, Community Edition](https://github.com/sgossner/VSCO-2-CE) and [Karoryfer Big Rusty Drums](https://github.com/sfzinstruments/karoryfer.big-rusty-drums), CC0.
* The singers use [VocalSet](https://doi.org/10.5281/zenodo.1442513) by Wilkins, Seetharaman, Wahl and Pardo (2018), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), via [Epic Choir by thepok](https://github.com/thepok/epic-choir). The voices are retuned, layered and sequenced for the film.
* [The whale's calls](voice.md) were recorded in American Samoa and Glacier Bay. They are separate from the choir and the breath in the spray.
* All other field recordings are listed with their authors, links, CC0 dedications and checksums in the [sound log](foley.json).

Carry the [recording credit](credit.txt) into the film's sources and export metadata.
