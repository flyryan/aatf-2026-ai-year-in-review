# Answer and No Push

[Answer](Answer.abc) opens with the five notes from [October](../../october/music.md) on harp and cellos. The speaker on the workbench answers the three lines of the haiku. Its G, A and D come back when the camera finds the satellite in orbit. The pen and the hovering hand get a quieter passage on piano, cello and clarinet.

From 0:37.5 each of the five demonstrations gets one note of the theme, D, E, F♯, A, D. At 1:04 the piano, cello and clarinet take up a question over the shipping route. At 1:24.5 the bass settles on a low D and the top line holds through the collapse. The five notes return in two different rhythms under the windmill. The high D in the violins meets the marble at 1:33.25. The cellos take another 1.25 seconds to get there. The music picks up the tempo of the pub as the bell rings.

[Tomorrow](../../riemann/README.md) starts at 1:54. Keep the interview, the last reflections in the hall and the silence around the chirp at their original levels. Above the city the camera stays in flight for four extra seconds. The [city passage](../../../tools/november-audio/city.py) lets the singers hold E to the next downbeat at 4:40.37, then lets the hall ring out under a single horn. The horn descends B, G♯, F♯, E. The strings and clarinet answer F♯, G♯, B, C♯. The two bars broaden, then pick up the tempo again.

[No Push](NoPush.abc) takes over the answer at the first glint, 4:44.37. Play the first ten bars one whole tone above the lead sheet. At 4:57.5 the strings carry the return to the desk. The music returns to D for the star, reaches 150 beats per minute at the haiku and holds that tempo through the last frame.

At 5:33.6 the last glint on the record opens [Link](Link.abc). The harp follows the signal as it divides. Viola and flute trace the three changes of direction in the two virtual sticks. Twelve lights advance across the screen, one per beat. The second bank plays D, E, F♯, A, D and climbs one step higher to E. The cello holds A underneath the last two lights.

The cellos follow Ben’s switches. Clarinet and oboe answer across the green. Nine pizzicati mark one open box and eight closed cartons. As the sample tray slides in, the orchestra plays the five notes once more. The first drop meets the high D. The chapter ends on an A in the violins, half a beat before bar 42, and they hold it over the cut.

## Perform the score

Run the following from the project root with FFmpeg, Python and uv. The first three commands check the sample libraries and fetch missing files.

```sh
python3 -B tools/july-samples.py
python3 -B tools/riemann-samples.py
python3 -B tools/october-samples.py
uv run --python 3.10 tools/november-audio/score.py
```

The [conductor](../../../tools/november-audio/score.py) counts bars from zero, with four quarter notes per bar. It checks every measure and the timing of the five-note statements. Both 48 kHz stereo recordings in `working/november/audio/` include two seconds of lead-in. In `Answer.wav`, November starts at 0:02. In `NoPush.wav`, 0:02 corresponds to 4:44 in November. The latter includes the four bars that lead into December.

The mixer performs the [two desk passages](../../../tools/november-audio/office.py) separately. The first enters partway through bar 39 of Answer on G major seventh. The second enters partway through bar 7 of No Push on A major seventh. Each adds 19 quarter notes over eight seconds, with a single bar of three. The quarter note returns to its original length at the end of each passage. Both crossfades fall inside the added time.

Each nameplate movement has its own effects track. The [mixer](../../../tools/november-audio/mix.py) positions it by the final latch contact after joining the music. This keeps the first descent out of the opening crossfade on both desks.

The [control sequence](../../../tools/november-audio/controls.py) enters bar 25 of No Push after three eighth notes. The first and last measures of Link share its D/A chord. Start after the third eighth in the first measure and return after the third eighth in the last. The extra five bars take eight seconds. Both joins fall inside that interval, preserving every sample of the original recording.

The orchestra uses [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) with the same [seating and instruments as October](../../../tools/october-orchestra.py). The singers are the same voices as in [Tomorrow](../../riemann/foley/README.md). These are retuned and layered [VocalSet](https://doi.org/10.5281/zenodo.1442513) recordings by Wilkins, Seetharaman, Wahl and Pardo (2018), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) via [epic-choir by thepok](https://github.com/thepok/epic-choir). Keep the [credit](../../riemann/credit.txt) in the full cut.

## Mix November

The [mixer](../../../tools/november-audio/mix.py) needs the instrument libraries above, Node.js and the lossless masters of [October](../../october/music.md#mix-the-chapter-and-authoring-cut) at `working/october/review.wav` and [Tomorrow](../../riemann/README.md#rebuild-and-review) at `working/riemann/score.wav` with its `mix/Music.wav` and `mix/Foley.wav` stems. It follows the animation for the [effects](../foley/README.md#listening-guide).

```sh
uv run --python 3.10 tools/november-audio/mix.py --master
node --experimental-strip-types --test tests/november-audio.mjs
```

The first command also replaces `public/november/review.m4a`, the finished sound, with an [earlier mix](../../../docs/releases.md#the-finished-sound). `git restore public/november/review.m4a` brings it back.

Omit `--master` for a chapter audition. Add `--cache-music` to reuse the two main performances and `City.wav` while editing the cutaways or effects. The isolated effects and the full 6:08 chapter are `November-Foley.wav` and `November-Preview.wav` in `working/november/audio/`. The effects file holds just the new sounds. Tomorrow’s effects stay in its own recording.

The master preserves October’s first 19:30 sample for sample. The pickup enters two seconds before November. Only the first 690 ms and last 912.5 ms of Tomorrow overlap the new recordings. The mixer checks the rest against the approved master after writing the WAV.

The 25:40 authoring cut is a 24-bit stereo WAV at `working/november/review.wav`. The player uses `public/november/review.m4a`, a 48 kHz fast-start AAC-LC file at 128 kbps. The [encoder](../../../tools/november-audio/player.py) switches between the short and extended cuts on identical AAC frames around the first desk and rain. Four seconds above the city span 187½ AAC frames, so the extended cut runs continuously from the start of that passage. The AAC measures −17.9 LUFS and −1.7 dBTP overall, −18.1 LUFS and −2.7 dBTP for November. The full cut with Previously runs 26:12.

For the city revision, add `--city-reference DIR` to `--master` with the approved 25:36 `review.wav` and `review.m4a` in `DIR`. Before the city passage, this verifies the unchanged WAV samples and copies those AAC packets around the revised pen, factory arm and marble. A fresh build from the original scores uses the command above.

## Revise effects at fixed times

Use the 48 kHz lossless master as the source. Keep a copy of its matching AAC. For short changes, the [splice helper](../../../tools/november-audio/player.py) accepts a list of `(first, stop, 0)` sample offsets on the authoring clock. Give it the original AAC, an encode of the revised WAV and a new target path in the same directory. Pass the Riemann credit and leave `handoff` unset. It finds matching packets on both sides of each change and verifies the packet sequence after the join. The [scene checks](../../../tests/film-effects.mjs) and [November audio checks](../../../tests/november-audio.mjs) listen to the files the player loads.

The [rewind](../../../tools/previously-score.py) writes an 84-second audition and a 48-second `working/previously/intro.m4a`. Render the [notebook](../../overture/foley/README.md) first, or set `AATF_OPENING_WAV` to the revised 52-second WAV. After review, the 48-second file goes in `public/previously/`. The [release join](../../../tools/previously-film.mjs) resumes the authoring cut at 0:16. The 26:12 soundtrack measures −18.0 LUFS and −1.7 dBTP.

## Continue into December

Use `working/november/audio/December-Pickup.wav` from November 6:06, replacing the last two seconds of the authoring cut. The file includes the full swing of the arm and eight more seconds of music. December starts at 0:02 in this recording.

One orchestra plays through the cut. November’s beat is 0.20 seconds behind December’s there, so `Crossing` in the [conductor](../../../tools/november-audio/score.py) pushes for twenty beats, from the last drop in the lab to `orbit` at 6.4 seconds into December. The beat goes from 150 to 158 per minute and back. Horn and cellos play the five notes on A and on D while the violins hold their A and then climb. The bass walks from A to G and F♯ and returns to A for the last bar. Both months come down on D together.

[December’s players](../../../tools/december-audio/arrive.py) join in bar 43 on November’s clock. Print them again after any change to it. `Crossing` keeps the loudness of the first recording as a fixed number, so everything before bar 38 stays the same sample for sample.
