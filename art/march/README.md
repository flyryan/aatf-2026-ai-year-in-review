# AATF’s 2026 AI Year in Review · March

[Watch the public cut](https://2026.aatf.ai/) or [start at March](https://2026.aatf.ai/#t=131). The [release record](../../working/qa/hosted/release.md) includes the live checks.

Open the [standalone player](../../AATF-2026-March.html) and select **Play March** for 38 seconds. **Play from the beginning** includes the opening, January and February for 2 minutes 49 seconds. **Sources** pauses on the current story. The March section includes the four scenes and 28 other reports. Select the time above any of the four headlines to play that scene.

| Film time | March time | What happens |
| --- | --- | --- |
| 2:11–2:20 | 0:00–0:09 | February’s puzzle appears on a monitor. Skunky dozes off as an AI agent runs training experiments. The first three clicks are far apart. The hundredth arrives at sunrise. |
| 2:20–2:29 | 0:09–0:18 | Skunky lifts the smart glasses. A question about the next step in making tea appears beside the cup. Watch the tea bag dip and its tag swing over the rim. |
| 2:29–2:38 | 0:18–0:27 | The cup stays beside Skunky. He asks Claude to open his windmill photo. The camera follows the request from his phone into the next room, where the cursor opens the file on his Mac. |
| 2:38–2:49 | 0:27–0:38 | The coast in the photo turns over in tiles. January’s windmill lands on the island. The bridge swings into place, the marble rolls across and the windmill starts. |

The [silent March cut](../../AATF-2026-March-Silent.mp4) has the same 38 seconds of video with the audio track removed. The [comparison](../../working/qa/march/anatomy/before-after.jpg) pairs the earlier and revised frames at the same timestamps.

The night desk, kitchen and Dispatch room use square paintings with space below the desk. The camera can reveal the front edge and cabinetry on a taller display without bending the grain or changing the relative size of the props. The window and computer still align with the original sky and screen animation.

## Take a turn

Choose **Try the game** at the end. Tap or click the marble and bridge in either order. Tab, Enter and Space also work. The controls give feedback after each move. **Reset** works during a move. **Back to film** or Escape returns to the end of the film. No response is required during playback.

The board uses the same track, camera geometry and animation timings in both modes. A completed turn stays in memory for the planned July callback. Closing the page clears it. The game sends no data. **Reduce motion** switches to still compositions and gives immediate feedback for both moves. Muting the film silences the game.

## Source notes

- [Karpathy’s estimate](https://github.com/karpathy/autoresearch) assumes five minutes of training per experiment on one GPU. The display illustrates throughput. Each mark represents a completed experiment regardless of the result.
- [CrossSense’s prototype](https://www.crosssense.com/product/) gives spoken prompts. AATF wrote an example about the tea bag and displayed it as a caption. The [March 18 announcement](https://www.crosssense.com/blog/crosssense-wins-the-longitude-prize-on-dementia/) concerned the Longitude Prize on Dementia.
- [Anthropic’s March 23 preview](https://claude.com/resources/articles/dispatch-and-computer-use) added control of the mouse and keyboard on a Mac. Dispatch was available earlier. AATF staged the phone request, Mac desktop and photo album.
- [ARC Prize](https://arcprize.org/blog/arc-agi-3-launch) introduced interactive games with no instructions or stated goals. The [launch result](https://arcprize.org/leaderboard) came from the 55 semi-private games. The score combined progress and action efficiency. [The scoring rules changed in April](https://arcprize.org/blog/arc-agi-3-human-dataset). February’s puzzle scores used a different benchmark. The tabletop game is an AATF original made for this film.

## Art and sound

[OpenRouter receipts](usage.json) cover seven visual studies and nine production elements from Nano Banana 3. The [night](night.webp), [tea](tea.webp), [phone](dispatch.webp), [alternate framing](pocket.webp) and [tabletop](harbor.webp) studies established the shots. The first [handset](handset.webp) and the [pointing pose](arms-phone.webp) stay here for reference. The film keeps the original AATF and TrendAI marks. Skunky has no teeth or headset.

In the night scene, Skunky rests his chin on [folded forearms](../../public/march/arms-rest.webp). His shoulders rise slightly while both elbows stay on the desk. In the Dispatch scene, one paw cradles [the phone](../../public/march/cradle.webp). The other follows a two-joint reach. At [2:31.45](https://2026.aatf.ai/#t=151.45), his fingertip presses the Send button. The phone and grip are 32% smaller in the [new framing](../../working/qa/march/proportions/before-after.jpg), which brings the fingers on both paws to the same scale. Skunky’s head, eyes and tail follow the action in both shots.

The photo and the game share January’s windmill and limewash. March shows it head-on with the axle, windows and doorway in line. The tower stays upright as the photo turns into the game. The [score notes](music.md) include cue times and the handoff to April.

## Local build

From the project root, `npm run march` rebuilds the player from the prepared art and score. The file embeds all media, type and references. Reading the linked articles requires an internet connection. For development, open `/march.html` under the project’s Vite server. Add `#t=138.4` to inspect the hundredth trial, `#t=144` for the prompt, `#t=151.45` for the tap, `#t=158.4` for the photo transition or `#t=169` for the game.

```sh
npm run outline
npm run march
npm test
uv run --offline --with playwright python tests/march.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/march.py
```

Run `node tools/march-art.mjs` only to reprocess the local image masters. Run `uv run --offline tools/march-score.py` to rebuild the sound from the February master. Rebuild the player after changing art, score, copy or animation.

## Video

The [38-second video](../../AATF-2026-March-Only.mp4) and [portrait version](../../AATF-2026-March-Only-Portrait.mp4) run at 1080p and 30 fps. The [transition](../../AATF-2026-March-Bridge.mp4) and [portrait transition](../../AATF-2026-March-Bridge-Portrait.mp4) run at 720p and 60 fps. The [combined film](../../AATF-2026-March.mp4) and [portrait film](../../AATF-2026-March-Portrait.mp4) include the earlier chapters.

```sh
uv run --offline --with playwright python tools/overture-render.py --march --chapter --threads 3
uv run --offline --with playwright python tools/overture-render.py --march --bridge --threads 3
python3 tools/overture-assemble.py March
```

Run each command again with `--portrait` for a vertical cut. Assembly checks both video streams, all 5,070 frame timestamps and the complete audio track against the inputs. If an earlier scene changes, use `uv run --offline --with playwright python tools/overture-render.py --march --threads 3` to render the full film from the browser.

To refresh the silent review copy after a new landscape render, run the command below. The browser tests mute their own audio output while checking the film clock and the game.

```sh
ffmpeg -nostdin -v error -y -i AATF-2026-March-Only.mp4 -map 0:v:0 -an -c:v copy -movflags +faststart -metadata 'title=AATF’s 2026 AI Year in Review · March · Silent preview' AATF-2026-March-Silent.mp4
```
