# Publishing the film

[The Flyryan repository](https://github.com/flyryan/2026-ai-year-in-review) publishes [2026.aatf.ai](https://2026.aatf.ai/). Keep story work on `dev` and merge approved cuts into `main`. Every push to `main` starts a production run, including a direct push. Use the pull request to check the cut before it goes live.

## Before merging

1. If any picture or time in the film changed, redraw the small pictures above the scrubber and run `npm run drawn` (both below), and commit what they write.
2. Check the month in [tools/review.mjs](../tools/review.mjs). Run `npm ci`, `npm test`, `npm run review:site` and `node tools/check-film.mjs` with Node 24, Chrome and FFmpeg installed.
3. Open `AATF-2026-Film.html`. Check the handoff into the new chapter, then seek to a late scene and open Sources. When the running time changes, update the watch link and timestamps in the README.
4. Check the page as the site serves it, wide and upright. It takes about four minutes and needs the build from step 2:

   ```sh
   node tools/ending/join/check.mjs
   FILM_SIZE=550x950 node tools/ending/join/check.mjs
   node tools/check-controls.mjs
   ```

   The last one uses the player: the list of stories, the speeds, keys, taps and the way back. A new part of the making-of needs a name for that list in [parts.ts](../src/december/parts.ts).

   The pull request only plays the offline film. The publisher opens the served page for the first time after the merge, and a fault there stops the release.
5. Push to `dev` and open a pull request into `main`. Wait for the four parts of **Run the tests** and for **Check the film** to pass. They run side by side. The second one also builds the newest preview if it goes beyond the approved month. Publishing is skipped on branches and pull requests.

### The pictures above the scrubber

They are drawn from the film itself and kept in `public/peek`, two minutes to a sheet, with their times in `art/peek/pictures.json`. Times on the command line are the ones the scrubber on the site shows, in seconds.

```sh
npm run peek -- 1572 1760   # a scene was edited: the sheets that cover it
npm run peek -- 1572        # the film got longer or shorter: from the change to the end
npm run peek                # every sheet, a few minutes
```

Look at each sheet that changed. `npm test` fails when the film’s length, or the place of a cut, no longer matches the pictures. It can’t tell when a scene looks different at the same length, so run the tool after every change to the picture.

### When each picture is drawn

Chrome would unpack a picture file in the middle of the frame that draws it first. The player has it done a few seconds earlier, and needs to know when that is. `src/overture/drawn.json` says so, wide and upright in one list, from the rewind to the end of December. The closing looks after its own pictures.

```sh
npm run drawn               # after every change to a picture or a time before the closing, a few minutes
```

`npm test` fails when the list belongs to an older length of the film or names a picture that no longer exists. It can’t tell when a scene moved at the same length. A picture with a wrong time is still drawn, but the film may stumble there.

### What the page loads first

The cover needs the player and the look back at 2025, and nothing else. So the months, more than nine tenths of the script, are a file of their own. The page fetches it while the cover stands. If Play is pressed first, the pictures of 2025 come before it. It runs on the cover or while the look back stands still, because running it holds up a slow phone for a few pictures. A link into the film fetches it at once.

`src/previously/ahead.ts` decides when, and `tools/ending/apart.mjs` makes the files. Whatever the cover imports ends up in the first file, so import a month only in `src/december/months.ts`. `npm test` fails when one script leans on another that comes later.

### The link that starts the film

`https://2026.aatf.ai/#play` is the address behind “Play the film” on AI News Daily. The film starts by itself, once: `src/overture/early.js` takes the marker out of the address before anything else, so a reload, a copied address or a bookmark shows the cover. In a tab that opens behind the others it waits until somebody looks. Whoever asks for less motion gets the cover.

Chrome only lets the sound start there if the click came from a page of the same site and the link sends its referrer. So the link may have `rel="noopener"`, but not `noreferrer`. Where a browser holds the sound back, the film runs in silence with the button “Turn on sound”, and the first press anywhere brings the sound in.

`#play&t=1213` starts at that second. News Daily knows it from the cookie `yir2026`, which the film leaves for all of `aatf.ai` whenever it keeps somebody’s place (`src/overture/left.ts`): `1213.2372.11` is the second, the film’s length and the month, `done` means that somebody has reached the ending. It is written on `aatf.ai` and its subdomains only. `node tools/check-controls.mjs banner` checks both sides on this machine and needs OpenSSL.

### Where the film ends

The complete film goes live in one piece as soon as it is ready: the last three stories of December, the landing and the credits. That is `credits` below. Nothing waits for December 31. That day is only the announcement.

One word in [src/ending/release.json](../src/ending/release.json) decides it. The clock, the sound, the slider, the page and the offline copy follow.

| `ends` | The film runs to | Its sound |
| --- | --- | --- |
| `december` | 32:44 | `public/december/review.m4a` |
| `landing` | 33:36, the page with the three dots | `public/ending/landing.m4a` |
| `credits` | 39:32, the morning after the credits | `public/ending/review.m4a` |

Change the word and run `npm run peek -- 1800`. The sound of the finished film is described [below](#the-finished-sound). When a station’s description changed, run `node tools/ending/says.mjs`; also when the film got longer or shorter, because the last of the eight towers says how long it is. The day of the release is `released` in `src/ending/year/numbers.ts`. When the film has room for another eight seconds, that tower needs one more picture: `src/ending/year/later.ts`. To try another end without changing the file, put `FILM_ENDS=credits` in front of any of these commands.

The ending waits in a script, a stylesheet and files of its own. The page fetches the script and the stylesheet about 220 seconds before December is over, if nothing else is loading, and uses them 20 seconds later, while the picture is almost still. The rest follows 75 seconds before the end of December, or when somebody jumps past that point. `tools/check-film.mjs` fails if anything of it comes earlier. `node tools/ending/hosted.mjs 4173` serves the built site on this computer by the Worker’s own rules.

### The finished sound

The film’s sound is one approved mix of 39:32.0. The effects and joins were made over again after the chapters had been printed, and laid into the lossless mix as signed changes. The files under `public/` were encoded from that. The scripts here made the mix underneath: running `print.py`, `join.py` or a month’s own mix script brings the older sound back.

To change it, edit the lossless 39:32.0 and encode the chapters from it again. That master, the approved changes and the scripts that encoded them are too large for the repository. AATF keeps them, and a clone doesn’t have them.

### December 31: the page he looks at that evening

In the first seconds of the landing, at 32:46.8, Skunky presses a key and the old monitor changes from the last news to the front page of AI News Daily of December 31, 2026. It stays until the lamp goes off. [src/ending/landing/eve.json](../src/ending/landing/eve.json) holds its date and headline. It has no test card: until that edition is out, the front page of December 30 is there with its own date. A test fails with any older one, so that can’t be released.

The edition is usually out by half past three in the morning, US Eastern. When it is on [AI News Daily](https://news.aatf.ai/?date=2026-12-31), run this on `dev`:

```sh
node art/ending/dawn/edition.mjs --eve  # fetches cover, date and headline
node art/ending/lamp/closing.mjs        # the same page on the leaf “In the film”, at 37:03
node tools/ending/says.mjs              # the headline for screen readers
node tools/ending/shoot.mjs --at 2.8:3.2:.05,3.6,5,22 --size 1920x1080 --out working/eve/wide
node tools/ending/shoot.mjs --at 2.8:3.2:.05,3.6,5,22 --size 590x1280 --out working/eve/phone
npm run peek -- 1966 1987               # the sheet with his monitor above the scrubber
npm run peek -- 2221 2229               # and the one with the leaf
npm test
```

Look at the pictures in `working/eve`. Date and headline should stand well on the glass, with no letter missing. For other words, run the first command again with `--headline "…"`, then the others.

The second command needs a graphics card and takes about two minutes. When the ending explains the lamp, his monitor is seen once more, on a leaf of glass cut from the closing. A test fails while that leaf shows another page than the closing. Look at `public/ending/lamp/film.avif` and `lever.avif`: 32 and 20 small pictures, with the new page on the monitor until the lamp goes off.

The first command writes nothing if the edition isn’t there yet. These files change: `src/ending/landing/eve.json`, `public/ending/landing/eve.webp`, `public/ending/lamp/film.avif`, `public/ending/lamp/lever.avif`, `art/ending/lamp/closing.json`, `src/ending/says.json`, `public/peek/16.avif`, `public/peek/18.avif` and `art/peek/pictures.json`. Commit them and open a pull request into `main` as above. The film’s length and its sound stay the same, and so does the morning.

### January 1: the day’s news on the monitor

The last picture of the film shows an old monitor on Skunky’s desk. Until the first edition of the new year is out, it shows a test card. After that it shows the cover, the date and the headline of January 1, 2027. One small file decides it, [src/ending/dawn/edition.json](../src/ending/dawn/edition.json). The film’s length and its sound stay the same.

When the edition is on [AI News Daily](https://news.aatf.ai/?date=2027-01-01), run this on `dev`:

```sh
node art/ending/dawn/edition.mjs        # fetches cover, date and headline
rm public/ending/dawn/town.webp         # only the test card needs it
node tools/ending/says.mjs              # the headline for screen readers
node tools/ending/shoot.mjs --only dawn --at 14 --size 1920x1080 --out working/dawn/wide
node tools/ending/shoot.mjs --only dawn --at 14 --size 590x1280 --out working/dawn/phone
npm run peek -- 2312                    # the last sheet above the scrubber
npm test
```

The headline is the edition’s first topic. Look at both pictures in `working/dawn`: it should stand well on the glass, with no letter missing. For other words, run the first command again with `--headline "…"`, then `says.mjs`, the pictures and `peek`.

The first command writes nothing if the edition isn’t there yet. These files change: `edition.json`, `edition.webp` and `town.webp` for the monitor, `src/ending/says.json`, `public/peek/19.avif` and `art/peek/pictures.json`. Commit them and open a pull request into `main` as above. Merging it publishes the new picture.

To go back to the test card, run `node art/ending/dawn/edition.mjs --waiting` and `git checkout <commit> -- public/ending/dawn/town.webp` with a commit that still has it, then `says.mjs` and `peek`.

## After merging

Follow the [Film workflow](https://github.com/flyryan/2026-ai-year-in-review/actions/workflows/film.yml). **Publish to 2026.aatf.ai** uses the tested build from the same run. It uploads only files that Cloudflare doesn’t have, checks a seek near the end of the score and opens the staged film in Chrome. The last step replaces one entry page. Existing viewers keep their own copies of the artwork, code and score at stable URLs.

Compare the public response with the merge commit. For a checkout with the Flyryan remote named `flyryan`, run

```sh
git ls-remote flyryan refs/heads/main
curl -fsSI https://2026.aatf.ai/ | grep -i '^x-review-commit:'
```

The two commit IDs should match. A fresh clone usually calls the remote `origin`. To check playback again, build that commit locally and run `node tools/check-film.mjs https://2026.aatf.ai/`.

## Refreshing the public copy

This repository publishes the film and stays private. A second, public one, `flyryan/aatf-2026-ai-year-in-review`, has the same history without what we can’t pass on: Gotham, and the sound files cut from the Numberphile interview and the Twitter chirp. After a release, bring it up to date with one command. It needs [git-filter-repo](https://github.com/newren/git-filter-repo) and about 3 GB of room for a few minutes.

```sh
git fetch flyryan
python3 tools/public-copy/make.py ../public-copy --from flyryan/main
```

It also needs a private list of internal details to change in every commit. The list is in `.git/info/public-copy.txt` of the maintainer’s checkout, or wherever `--private` points, and the command stops without it.

The command makes or updates the folder and reads every object in it for anything that must not be there. It pushes nothing and prints the command that would. In the copy, [a narrowed Montserrat](../tools/public-copy/stand-in/face.py) stands in for Gotham, so it installs, builds and passes its tests. If the script stops because words it expects are gone, change that line in [make.py](../tools/public-copy/make.py).

## The behind-the-scenes page

[flyryan.github.io/aatf-2026-ai-year-in-review](https://flyryan.github.io/aatf-2026-ai-year-in-review/) is built from [behind/](../behind) with `npm run behind`. A push to `main` of the public copy publishes it, through [page.yml](../.github/workflows/page.yml). It never comes from this repository, because the outline page here holds Gotham.

`npx vite --config vite.behind.ts` shows the page while you work on it. These commands make its pictures and data again:

```sh
python3 tools/behind/history.py ../public-copy   # one row for each change
node tools/behind/pictures.mjs                   # frames of the film
node tools/behind/drafts.mjs FOLDER              # old versions of a shot
```

## If a release fails

If the entry page still identifies the previous commit, viewers still have the last good cut. Correct the build on `dev` or rerun a transient failure on the current `main` commit. The publisher rejects older runs.

To undo a published change, revert the release pull request into a new branch from `main`. Keep the release workflow and the Worker in place. Run the checks, merge the revert and verify the new commit ID. Merge the fix back into `dev` before the next cut.

## Cloudflare infrastructure

The `aatf-2026-ai-review` Worker fronts a private R2 bucket. Only the designated GitHub-hosted job from this repository’s `main` branch can publish the site. It presents a short-lived GitHub identity. The Worker validates the signature, audience, owner, repository, ref, event and workflow. Every file has a SHA-256 address and R2 verifies the bytes during upload.

Site releases have no account token and cannot modify the Worker. Changes to the Worker itself or its bindings need a separate infrastructure rollout by a Cloudflare maintainer. Build the current approved cut first, run `npx wrangler deploy --dry-run -c wrangler.opening.jsonc`, then stage a version with `npx wrangler versions upload -c wrangler.opening.jsonc`. Check the static assets and the private `RELEASES` binding before routing traffic to that version in Cloudflare. Keep the `--dry-run` on `deploy`: without it the Worker goes live at once, and `versions upload --dry-run` doesn’t check the size of the files. To try it on the real address first, run `npx wrangler versions deploy -c wrangler.opening.jsonc` with the new version at 0% and the previous one at 100%, then send requests with the header `Cloudflare-Workers-Version-Overrides: aatf-2026-ai-review="<version id>"`. Nobody without the header reaches the new version. Keep the previous Worker version available for rollback. Normal film releases only need the GitHub merge.

Search engines may list the film from December 31, 2026. The build leaves the `noindex` tag out of the page and opens `robots.txt`, and the Worker leaves its `X-Robots-Tag` off the page, the cover and `robots.txt`. The files behind the film keep theirs. All three have to agree, so roll out the Worker together with that release and check `curl -sI https://2026.aatf.ai/`.

The site build writes a `.assetsignore` that leaves the sound out of the static assets, because Cloudflare turns down the whole upload if one file is larger than 25 MiB. Viewers get the sound from the bucket. The build stops if any other file is too large. Instead of building the site again, you can fetch the published one for a day after its release, as the artifact `film` of its workflow run. GitHub leaves hidden files out of it, so write the line `/audio/` into `working/overture/site/.assetsignore` again.

### Packed page

A release stores the page twice: as `index.html` and, packed with Brotli, as `index-br.txt`. The Worker sends the packed one to browsers that accept Brotli and the plain one to everybody else. The publisher unpacks the packed page and compares it with the build before it switches the release. The Worker and the release can go out in either order, because an older Worker ignores the packed page and a newer Worker sends the plain page of an older release. Rolling the Worker back is enough to undo it.

### Riemann interview

Before the first release containing the Riemann feature, verify the Worker supports `video/mp4` and byte ranges for the Numberphile clip. The site workflow cannot update the Worker. If the previous version is still serving, use the separate infrastructure rollout above first. Verify a request for bytes 0–1023 of the clip’s hashed URL returns 206 with the correct content type and range. Play the full interview and seek back into it on the published player.
