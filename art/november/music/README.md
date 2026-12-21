# Answer and No Push

[Answer](Answer.abc) opens with the five notes from [October](../../october/music.md) on harp and cellos. The speaker on the workbench answers the three lines of the haiku. Its G, A and D come back when the camera finds the satellite in orbit. The pen and the hovering hand get a quieter passage on piano, cello and clarinet.

From 0:37.5 each of the five demonstrations gets one note of the theme, D, E, F♯, A, D. At 1:16.5 the bass settles on a low D and the top line holds through the collapse. The five notes return in two different rhythms under the windmill. The high D in the violins meets the marble at 1:25.25. The cellos take another 1.25 seconds to get there. The music picks up the tempo of the pub as the bell rings.

[Tomorrow](../../riemann/README.md) plays from 1:46 to 4:32. Leave the original print at unity, including the interview, the last reflections in the hall and the silence around the chirp.

[No Push](NoPush.abc) enters on the second beat of Tomorrow’s last bar at 4:31.0875. The [choir and organ](../../../tools/november-audio/spire.py) carry the E major chord through the spire. The downbeat falls on the first glint at 4:32.37. Play the first ten bars one whole tone above the lead sheet. The music returns to D for the star, reaches 150 beats per minute at the haiku and holds that tempo through the last frame.

The cellos follow Ben’s switches. Clarinet and oboe answer across the green. Nine pizzicati travel from the centre of the pizza box clockwise around the edge. As the sample tray slides in, the orchestra plays the five notes once more. The first drop meets the high D. The chapter ends on a tied A, half a beat before bar 42. A second group of strings runs up to the B above it. That B falls on December’s first downbeat, 0.20 seconds into the month.

## Perform the score

Run the following from the project root with FFmpeg, Python and uv. The first three commands check the sample libraries and fetch missing files.

```sh
python3 -B tools/july-samples.py
python3 -B tools/riemann-samples.py
python3 -B tools/october-samples.py
uv run --python 3.10 tools/november-audio/score.py
```

The [conductor](../../../tools/november-audio/score.py) counts bars from zero, with four quarter notes per bar. It checks every measure and the timing of the five-note statements. Both 48 kHz stereo recordings in `working/november/audio/` include two seconds of lead-in. In `Answer.wav`, November starts at 0:02. In `NoPush.wav`, 0:02 corresponds to 4:32 in November. The latter includes four complete bars for December.

The orchestra uses [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) with the same [seating and instruments as October](../../../tools/october-orchestra.py). The singers are the same voices as in [Tomorrow](../../riemann/foley/README.md). These are retuned and layered [VocalSet](https://doi.org/10.5281/zenodo.1442513) recordings by Wilkins, Seetharaman, Wahl and Pardo (2018), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) via [epic-choir by thepok](https://github.com/thepok/epic-choir). Keep the [credit](../../riemann/credit.txt) in the full cut.
