# AATF’s 2026 AI Year in Review

[**Watch the film**](https://2026.aatf.ai/) · Through December 29 · 39:09 · [Start December at 26:12](https://2026.aatf.ai/#t=1572) · [Run it locally](#run-it-locally)

The [first 32 seconds](https://2026.aatf.ai/#t=1) take us back to the last line of our 2025 review. “2026 will be faster.” Skunky copies the prediction into his notebook. You can still see it there when he starts counting agents.

In January, Boris Cherny ran five Claude Code sessions at once in his terminal. In the opening scene, Skunky counts them as five terminal windows light up, each with its own note. By July, a harp and a piano play those five notes as a train pulls out of the station.

This browser film follows 2026 through the stories we covered in [AI News Daily](https://news.aatf.ai/). Open **Sources** during playback to pause on a story, check the reporting or jump to another date.

[![Skunky types at a wooden desk. On the monitor, snow falls around a windmill.](art/may/typing.webp)](https://2026.aatf.ai/#t=330)

## How Skunky learned to type

[Watch the shot at 5:30](https://2026.aatf.ai/#t=330). Skunky types “Make it snow.” As he presses Enter, his eyes turn to the screen a fraction of a second before his head follows.

In the first version, his arms disappeared below the frame. The paws at the keyboard looked like they belonged to someone else. We pulled the camera back until we could see both arms from shoulder to fingertip. The camera stays there for the whole shot.

- **Drawing.** We used Nano Banana 3 through OpenRouter for the [desk and character studies](art/may/README.md). The [taller painting](public/may/typing-room.webp) gives phones more room above the lamp and below the desk.
- **Motion.** A five-second Seedance 2.5 study helped us time the glance at the keys and the smile after Enter. The [face animation](src/may/typingFace.ts) follows that timing.
- **Keystrokes.** The [keyboard map](src/may/keyboard.ts) assigns each letter to a finger. The browser draws [both paws](src/may/paws.ts) and depresses the keys in time with the sound.

[See the commit that joined the pieces](https://github.com/flyryan/2026-ai-year-in-review/commit/c84a9c3b84ece0d8c3de41737a4f7d8aed2cff5e).

## Follow a detail through the film

**The windmill.** At [3:10](https://2026.aatf.ai/#t=190) a marble leaves its cup. The puzzle returns in April, [July](https://2026.aatf.ai/#t=601), [August](https://2026.aatf.ai/#t=670) and [September](https://2026.aatf.ai/#t=725), always starting where the marble last stopped. Ring both bells to open the bridge. In [November](https://2026.aatf.ai/#t=1293), the marble crosses on its 24th move and the sails turn. The [rules and shortest solution](research/windmill.md) explain how it works and what an ARC-AGI-3 score measures.

**The music.** Listen to the [opening](https://2026.aatf.ai/#t=38), then [July’s train](https://2026.aatf.ai/#t=530). The [lead sheet](art/july/July.abc) gives the tune. The [cue sheet](art/july/music.md) marks the moment the cellos take over the rhythm of the wheels.

**The greeting.** At [10:44](https://2026.aatf.ai/#t=644) a woman signs “Nice to meet you.” The phone translates, then Skunky waves. The [reference notes](art/august/README.md#the-greeting-at-1012) and [animation tests](tests/august.mjs) cover palm direction, fingertip contact and the pause before he answers.

**The observatory.** At [12:52](https://2026.aatf.ai/#t=772), the camera rises out of a pool and swings around Skunky. Compare the [Blender camera study](tools/navier-blender.py) with the [browser animation](src/september/witness.ts). The [flow notes](art/september/flow.md) describe how the lights trace the vortex.

## Run it locally

Use Node.js 24, npm, Google Chrome and FFmpeg (including `ffprobe`). Run these commands from the repository root.

```sh
npm ci
npm run review:site
node tools/check-film.mjs
```

Open `AATF-2026-Film.html` to watch offline. The artwork, fonts and score are in the file. Links to the original reporting need an internet connection.

To work on a chapter, switch to `dev` and run `npm run dev`. Open `/august.html` or `/september.html` on the local server. Those editing cuts start at Skunky’s desk. Add 32 seconds to find the same shot in the public film.

Run `npm run november:guide` with the November landscape export to build the [private scene guide](tools/scene-guide/README.md). Press **N** to pause and leave a note at the current time.

Run `node art/ending/landing/seams.mjs 1920x1080` after a change to a movement, a drawing or the camera in the closing. It finds pictures that leap although their neighbours move calmly. Run it as `1080x1920` too.

## Release a cut

Work on [dev](https://github.com/flyryan/2026-ai-year-in-review/tree/dev). The [release script](tools/review.mjs) selects the last approved month. Run `node tools/review.mjs --check-preview` to build and check a newer cut when one is available. Change the selected month only when that cut is ready for the site.

Open a pull request from `dev` to `main`. [GitHub Actions](https://github.com/flyryan/2026-ai-year-in-review/actions/workflows/film.yml) runs the tests and opens the film in Chrome. After the merge, it stages the build on Cloudflare, checks playback and audio seeking there, then switches the live homepage. An interrupted upload leaves the previous release in place.

See the [release notes for maintainers](docs/releases.md) for verification and rollback.

## Browse the production history

We started with [three pitches](2026-creative-directions.html) and a four-minute prototype. By August, the film was almost three times as long. [Fourteen tagged versions](https://github.com/flyryan/2026-ai-year-in-review/tags) show the production from the first sketches to the September work in progress.

To inspect April in a separate directory while keeping your current checkout open, run this from the repository root.

```sh
git worktree add --detach ../april-cut review/08-april
cd ../april-cut
npm ci
npm run april
```

<details>
<summary>How we reconstructed the early commits</summary>

The first Git snapshot bundled 797 files. We split it into 50 steps so you can follow one decision at a time. We recovered 13 earlier file versions from recorded Codex edits, including drafts of the vortex, paper planes and windmill. Search the log for `Recorded-Draft` to find those edits. The early steps share the snapshot date. We ordered them by how the pieces fit together, so the timestamps cannot tell you how long a shot took.

In the original history, the April player and its HTML appeared one commit before the code they needed. We grouped them with that code and paired a Firefox headline change with its matching reader update. From the second original commit onward, all 208 file trees matched their originals. Look for `Original-Commit` in each replayed commit message to trace it back.

The original signatures, private session records and reference footage stay in a separate archive.

</details>
