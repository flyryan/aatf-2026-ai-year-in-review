# Local scene review

Open `AATF-2026-October-Scenes.html` beside `AATF-2026-October-Only.mp4`.
The outline uses the October film’s own clock. The first frame is 0:00.

- Press **N** or choose **Add note**. The film pauses. An unsaved draft stays on this tab if you reload.
- Press **⌘+Enter** or **Ctrl+Enter** to save. Playback resumes if it was running when you started the note.
- Open **Notes** to revisit a time, edit or delete a note, or undo the last deletion. The small speech bubbles in **Scenes** show where you left notes.
- When you see **Saved to project**, tell Codex “Review my October notes.” Saving does not send a chat message. If only the browser has a copy, use **Copy for Codex** and paste into chat, or attach the downloaded Markdown file.

## Regenerating the guide

Run `npm run review:guide` from the project root after exporting the landscape MP4. The builder uses FFmpeg, FFprobe and the project dependencies. It reads the chapter timings, `art/october/guide.json`, the story outline and the sources. The `at` field selects a thumbnail in seconds from the start of each scene. A flashback can use `date` to display an earlier date without moving the playback cue. The PDF link appears when the companion PDF exists.

Run `npm run review:notes` to start the optional local receiver. Only one instance is needed. Reload the outline to merge any notes saved in this browser while the receiver was stopped. To test the full workflow against a temporary receiver and a fresh Chrome profile, run `npm run review:guide:check`. The smaller tests run in `npm test` without a video.

## Reading review notes

The receiver binds to `127.0.0.1:48326`. Only a local guide with the matching key can read and write `working/feedback/october.json`. Keep the generated HTML and `working/feedback/` private. They are ignored by Git and excluded from the public film. Only saved notes go to the receiver.

Read entries where `deleted` is false. `time` and `offset` are milliseconds within the reviewed film and the identified scene, respectively. `cut` identifies the MP4. The outline keeps the original time and uses the stable scene ID and offset to find the corresponding moment after a recut. An earlier note is still readable if its scene is gone. Avoid editing the JSON by hand because the browser merges updates by note ID and modification time.

When a scene moves inside another, `merged.id` and `merged.offsetSeconds` in the new scene’s guide entry locate the earlier footage. October’s “Fifty papers to revisit” now starts 13 seconds into “The Exponential Time Hypothesis.” A note two seconds into that footage replays at 4:09. The timestamp and title in the exported note still describe the original cut.
