# Production history

The film began with [three pitches](https://flyryan.github.io/aatf-2026-ai-year-in-review/pitches.html) and a four-minute prototype. Fourteen tags mark the way from there to the September work in progress, from `review/01-directions` to `review/14-september-workprint`.

## Build an old cut

The tags need the full history. In a shallow clone, run `git fetch --unshallow --tags` first. Then, from the repository root:

```sh
git worktree add --detach ../april-cut review/08-april
node tools/stand-in/install.mjs ../april-cut
cd ../april-cut
npm ci
npm run april
```

The film is set in Gotham. Before the last command, put your own `Gotham-Bold.otf` and `Gotham-Black.otf` in the new directory’s `public/fonts/`, or use the stand-in. Your current checkout stays as it is. The April cut is `AATF-2026-April.html` in the new directory.

## How we reconstructed the early commits

The first Git snapshot bundled 797 files. We split it into 50 steps so you can follow one decision at a time. We recovered 13 earlier file versions from recorded Codex edits, including drafts of the vortex, paper planes and windmill. Search the log for `Recorded-Draft` to find those edits. The early steps share the snapshot date. We ordered them by how the pieces fit together, so the timestamps cannot tell you how long a shot took.

In the original history, the April player and its HTML appeared one commit before the code they needed. We grouped them with that code and paired a Firefox headline change with its matching reader update. From the second original commit onward, all 208 file trees matched their originals. Look for `Original-Commit` in each replayed commit message to trace it back.

The original signatures, private session records and reference footage stay in a separate archive.
