# Local scene review

The guide and the movie beside it aren’t kept. [Make them](#regenerating-the-guide) first, then open `AATF-2026-October-Scenes.html`. It plays `AATF-2026-October-Only.mp4` from the same folder.
The outline uses the October film’s own clock. The first frame is 0:00.

- Press **N** or choose **Add note**. The film pauses. An unsaved draft stays on this tab if you reload.
- Press **⌘+Enter** or **Ctrl+Enter** to save. Playback resumes if it was running when you started the note.
- Open **Notes** to revisit a time, edit or delete a note, or undo the last deletion. The small speech bubbles in **Scenes** show where you left notes.
- When you see **Saved to project**, tell Codex “Review my October notes.” Saving does not send a chat message. If only the browser has a copy, use **Copy for Codex** and paste into chat, or attach the downloaded Markdown file.

## Regenerating the guide

Run these commands from the project root to export the landscape movie and update the guide together. The renderer reads the [October stereo master](../../art/october/music.md) at `working/october/review.wav`. It writes a 60 fps movie with a named, seekable chapter at each scene and keeps the previous movie in place until encoding finishes.

```sh
npm run october
uv run --with playwright python tools/overture-render.py --october --chapter
python3 tests/october-render.py
npm run review:guide -- --pdf
npm run review:guide:check
```

For the phone movie, add `--portrait` to the renderer and the Python check. The note-taking guide uses the landscape movie. The builder uses FFmpeg, FFprobe and the project dependencies. It reads the chapter timings, `art/october/guide.json`, the story outline and the sources. The `at` field selects a thumbnail in seconds from the start of each scene. Use `date` for a flashback or a later reaction. To link to a specific table or interview, set `source` to its exact label in one of that scene’s catalog records.

The optional `--pdf` flag uses uv and Python 3.12 to generate a printable outline under `working/october/output/pdf/`. A `section` heading starts a new page with up to five scenes. The PDF uses the same frames and links as the interactive outline. Select a scene title to open the source. Review notes stay private. If the movie, timings, copy, outline or catalog change, the next HTML build hides the old PDF link until you regenerate it.

Run `npm run review:notes` to start the optional local receiver. Use one receiver per active review. Reload the outline to merge any notes saved in this browser while the receiver was stopped. To test the full workflow against a temporary receiver and a fresh Chrome profile, run `npm run review:guide:check`. The smaller tests run in `npm test` without a video.

## Reading review notes

October and November each use `127.0.0.1:48326`. December uses `127.0.0.1:48327` so it can run alongside an earlier review. Only a local guide with the matching key can read and write `working/feedback/october.json`. Keep the generated HTML and `working/feedback/` private. They are ignored by Git and excluded from the public film. Only saved notes go to the receiver.

Read entries where `deleted` is false. `time` and `offset` are milliseconds within the reviewed film and the identified scene, respectively. `cut` identifies the MP4. The outline keeps the original time and uses the stable scene ID and offset to find the corresponding moment after a recut. An earlier note is still readable if its scene is gone. Avoid editing the JSON by hand because the browser merges updates by note ID and modification time.

When a scene moves inside another, `merged.id` and `merged.offsetSeconds` in the new scene’s guide entry locate the earlier footage. October’s “Fifty papers to revisit” now starts 13 seconds into “The Exponential Time Hypothesis.” A note two seconds into that footage replays at 4:09. The timestamp and title in the exported note still describe the original cut.

## November review

Start with the 1,540-second stereo master at `working/november/review.wav`. The November movie starts at 19:32 on the authoring clock and runs 6:08. The 32-second opening belongs to the full film and does not shift the chapter export or notes.

Run the landscape export and its checks from the project root. The two Python checks cover chapter markers, frame times, embedded credits and the motion of the Numberphile interview.

```sh
npm run november
uv run --with playwright python tools/overture-render.py --november --chapter --threads 3
python3 tests/october-render.py --november
uv run --python 3.12 tests/riemann-prints.py --november
npm run november:guide
npm run november:guide:check
```

For the 1080 × 1920 phone movie, add `--portrait` to the renderer and both Python checks. Both orientations use 60 fps. The guide uses the landscape movie, `AATF-2026-November-Only.mp4`. Both come out of the commands above. Open `AATF-2026-November-Scenes.html` beside the movie. The printable outline lives in `working/november/output/pdf/`. To save notes locally, run `npm run review:notes -- november`. The private notes file is `working/feedback/november.json`.

Each entry in `art/november/guide.json` needs `title`, `detail` and a thumbnail time `at` in seconds from the start of the scene. The Riemann sequence fills one 170-second entry with its own captions. Without `section` headings the printer groups up to four scenes per page by date. To choose page breaks, add a `section` title to the first scene of each page and use up to five scenes per page.

## December

Build the [December stereo master](../../art/december/README.md#rebuilding-the-sound) and both [Astra insert prints](../../art/astra/README.md) first. Keep the 57.6-second cuts beside the project files. The renderer uses the live scene code on each side and copies the approved shots in between.

```sh
npm run december:render
python3 tests/december-prints.py
npm run december:guide
npm run december:guide:check
npm run december:render -- --portrait
python3 tests/december-prints.py --portrait
```

For a sound or chapter-only revision, run the render commands again with `--remux` and repeat the checks. For an interrupted render with unchanged picture code and art, `--reuse` keeps each finished stretch of the film. Omit that flag after changing the animation.

When both are made, open `AATF-2026-December-Scenes.html` beside `AATF-2026-December-Only.mp4`. Use **N** to pause and write at any moment. To save notes directly to the project, run `npm run review:notes -- december` locally. The browser can also export the notes. The printable outline in `working/december/output/pdf/` includes the source of each story.
