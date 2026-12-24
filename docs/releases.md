# Publishing the film

[The Flyryan repository](https://github.com/flyryan/2026-ai-year-in-review) publishes [2026.aatf.ai](https://2026.aatf.ai/). Keep story work on `dev` and merge approved cuts into `main`. Every push to `main` starts a production run, including a direct push. Use the pull request to check the cut before it goes live.

## Before merging

1. If any picture in the film changed, redraw the small pictures above the scrubber (below) and commit them.
2. Check the month in [tools/review.mjs](../tools/review.mjs). Run `npm ci`, `npm test`, `npm run review:site` and `node tools/check-film.mjs` with Node 24, Chrome and FFmpeg installed.
3. Open `AATF-2026-Film.html`. Check the handoff into the new chapter, then seek to a late scene and open Sources. When the running time changes, update the watch link and timestamps in the README.
4. Push to `dev` and open a pull request into `main`. Wait for **Check the film** to pass. The check also builds the newest preview if it goes beyond the approved month. Publishing is skipped on branches and pull requests.

### The pictures above the scrubber

They are drawn from the film itself and kept in `public/peek`, two minutes to a sheet, with their times in `art/peek/pictures.json`. Times on the command line are the ones the scrubber on the site shows, in seconds.

```sh
npm run peek -- 1572 1760   # a scene was edited: the sheets that cover it
npm run peek -- 1572        # the film got longer or shorter: from the change to the end
npm run peek                # every sheet, a few minutes
```

Look at each sheet that changed. `npm test` fails when the film’s length, or the place of a cut, no longer matches the pictures. It can’t tell when a scene looks different at the same length, so run the tool after every change to the picture.

### Where the film ends

One word in [src/ending/release.json](../src/ending/release.json) decides it. The clock, the sound, the slider, the page and the offline copy follow.

| `ends` | The film runs to | Its sound |
| --- | --- | --- |
| `december` | 31:08 | `public/december/review.m4a` |
| `landing` | 32:04, the page with the three dots | `public/ending/landing.m4a` |
| `credits` | 36:04, the morning after the credits | `public/ending/review.m4a` |

Change the word and run `npm run peek -- 1800`. When the landing’s or December’s music changed, make the sound again: `print.py`, `join.py` and `alone.py` in [tools/ending/audio](../tools/ending/audio), in this order. When a station’s description changed, run `node tools/ending/says.mjs`. To try another end without changing the file, put `FILM_ENDS=credits` in front of any of these commands.

The ending waits in a script, a stylesheet and files of its own. The page fetches the first of them 75 seconds before December is over, or when somebody jumps past that point. `tools/check-film.mjs` fails if anything of it comes earlier. `node tools/ending/hosted.mjs 4173` serves the built site on this computer by the Worker’s own rules.

## After merging

Follow the [Film workflow](https://github.com/flyryan/2026-ai-year-in-review/actions/workflows/film.yml). **Publish to 2026.aatf.ai** uses the tested build from the same run. It uploads only files that Cloudflare doesn’t have, checks a seek near the end of the score and opens the staged film in Chrome. The last step replaces one entry page. Existing viewers keep their own copies of the artwork, code and score at stable URLs.

Compare the public response with the merge commit. For a checkout with the Flyryan remote named `flyryan`, run

```sh
git ls-remote flyryan refs/heads/main
curl -fsSI https://2026.aatf.ai/ | grep -i '^x-review-commit:'
```

The two commit IDs should match. A fresh clone usually calls the remote `origin`. To check playback again, build that commit locally and run `node tools/check-film.mjs https://2026.aatf.ai/`.

## If a release fails

If the entry page still identifies the previous commit, viewers still have the last good cut. Correct the build on `dev` or rerun a transient failure on the current `main` commit. The publisher rejects older runs.

To undo a published change, revert the release pull request into a new branch from `main`. Keep the release workflow and the Worker in place. Run the checks, merge the revert and verify the new commit ID. Merge the fix back into `dev` before the next cut.

## Cloudflare infrastructure

The `aatf-2026-ai-review` Worker fronts a private R2 bucket. Only the designated GitHub-hosted job from this repository’s `main` branch can publish the site. It presents a short-lived GitHub identity. The Worker validates the signature, audience, owner, repository, ref, event and workflow. Every file has a SHA-256 address and R2 verifies the bytes during upload.

Site releases have no account token and cannot modify the Worker. Changes to the Worker itself or its bindings need a separate infrastructure rollout by a Cloudflare maintainer. Build the current approved cut first, run `npx wrangler deploy --dry-run -c wrangler.opening.jsonc`, then stage a version with `npx wrangler versions upload -c wrangler.opening.jsonc`. Check the static assets and the private `RELEASES` binding before routing traffic to that version in Cloudflare. Keep the previous Worker version available for rollback. Normal film releases only need the GitHub merge.

### Riemann interview

Before the first release containing the Riemann feature, verify the Worker supports `video/mp4` and byte ranges for the Numberphile clip. The site workflow cannot update the Worker. If the previous version is still serving, use the separate infrastructure rollout above first. Verify a request for bytes 0–1023 of the clip’s hashed URL returns 206 with the correct content type and range. Play the full interview and seek back into it on the published player.
