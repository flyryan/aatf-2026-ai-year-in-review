# AATF’s 2026 AI Year in Review

[**Watch the film**](https://2026.aatf.ai/) · Through August · 11:13 · [Run it locally](#run-it-locally)

In January, Boris Cherny ran five Claude Code sessions at once in his terminal. In the opening scene, Skunky counts them as five terminal windows light up, each with its own note. By July, a harp and a piano play those five notes as a train pulls out of the station.

This browser film follows 2026 through the stories we covered in [AI News Daily](https://news.aatf.ai/). Open **Sources** during playback to pause on a story, check the reporting or jump to another date. September is still in production.

[![Skunky types at a wooden desk. On the monitor, snow falls around a windmill.](art/may/typing.webp)](https://2026.aatf.ai/#t=298)

## How Skunky learned to type

[Watch the shot at 4:58](https://2026.aatf.ai/#t=298). Skunky types “Make it snow.” As he presses Enter, his eyes turn to the screen a fraction of a second before his head follows.

In the first version, his arms disappeared below the frame. The paws at the keyboard looked like they belonged to someone else. We pulled the camera back until we could see both arms from shoulder to fingertip. The camera stays there for the whole shot.

- **Drawing.** We used Nano Banana 3 through OpenRouter for the [desk and character studies](art/may/README.md). The [taller painting](public/may/typing-room.webp) gives phones more room above the lamp and below the desk.
- **Motion.** A five-second Seedance 2.5 study helped us time the glance at the keys and the smile after Enter. The [face animation](src/may/typingFace.ts) follows that timing.
- **Keystrokes.** The [keyboard map](src/may/keyboard.ts) assigns each letter to a finger. The browser draws [both paws](src/may/paws.ts) and depresses the keys in time with the sound.

[See the commit that joined the pieces](https://github.com/flyryan/2026-ai-year-in-review/commit/c84a9c3b84ece0d8c3de41737a4f7d8aed2cff5e).

## Follow a detail through the film

**The windmill.** At [2:38](https://2026.aatf.ai/#t=158) a marble leaves its cup. The puzzle returns in April, [July](https://2026.aatf.ai/#t=569) and [August](https://2026.aatf.ai/#t=638), always starting where the marble last stopped. To open the bridge, you have to ring both bells. Turn one brass wheel and its neighbors turn the other way. The [rules and shortest solution](research/windmill.md) explain how it works and what an ARC-AGI-3 score measures.

**The music.** Listen to the [opening](https://2026.aatf.ai/#t=6), then [July’s train](https://2026.aatf.ai/#t=498). The [lead sheet](art/july/July.abc) gives the tune. The [cue sheet](art/july/music.md) marks the moment the cellos take over the rhythm of the wheels.

**The greeting.** At [10:12](https://2026.aatf.ai/#t=612) a woman signs “Nice to meet you.” The phone translates, then Skunky waves. The [reference notes](art/august/README.md#the-greeting-at-1012) and [animation tests](tests/august.mjs) cover palm direction, fingertip contact and the pause before he answers.

**The observatory.** In September’s work in progress, the camera rises out of a pool and swings around Skunky. Compare the [Blender camera study](tools/navier-blender.py) with the [browser animation](src/september/witness.ts). The [flow notes](art/september/flow.md) describe how the lights trace the vortex.

## Run it locally

From the repository root, use Node.js 24 and npm.

```sh
npm ci
npm run august
```

Open `AATF-2026-August.html` in a browser. The file includes the artwork, fonts and soundtrack. You can watch offline. The links to the original reporting need an internet connection.

- `npm run september` builds the work in progress as `AATF-2026-September.html`.
- `npm run dev` starts a local server. Open `/august.html` or `/september.html` at the address it prints. The root page shows the early prototype.
- `npm test` runs the automated checks. `npm run check` checks the TypeScript.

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
