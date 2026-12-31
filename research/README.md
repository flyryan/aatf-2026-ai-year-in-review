# AATF’s 2026 AI Year in Review

Read [the editorial outline](https://flyryan.github.io/aatf-2026-ai-year-in-review/outline.html). The same page is in this repository as [AATF-2026-Editorial-Outline.html](../AATF-2026-Editorial-Outline.html). Download it and it works offline. The storyboard plays the timed script and shows shot directions. [The finished film](https://2026.aatf.ai/) runs 39:32. It has a look back at 2025 in front and a longer ending than the script.

## Editing the review

1. Add evidence to `catalog/`. Give a new entry a unique `key` and assign it to a topic in `topics.json`. Several older files derive IDs from row position, so append to those files to keep existing references stable. `merged.json` groups duplicate records. `revisions.json` holds corrections and edited copy.
2. In `outline/01.json` through `outline/12.json`, use `feature` to choose the story that opens the reading edition. Its headline and paragraph travel together. Add supporting paragraphs to the story’s `notes` list when a result needs more context. `film.order` controls playback separately. The `also` list supplies extra reading for that month.
3. Keep the opening, closing and Skunky directions in `treatment.json`. The timed script runs 32:40, including the 52-second opening and 28-second close. Let a headline stay readable and finish a camera move even if that takes longer. Keep new scenes in event order. The clock uses `../src/fermat.js` in both versions. Its two captions occupy one shot, with a line break where the second run stops.
4. Update the comparisons in `evidence.json`. The reports in `checks/` document the research behind the choices. For every ARC-AGI-3 appearance, follow the [windmill plan](windmill.md). It records where the marble stops in each chapter.
5. From the project root, run `npm run outline` to rebuild the HTML, Markdown, JSON and CSV editions. Run `npm test` to check the timing, story selection, clock and archive dates. The browser checks in `tests/reader.py` and `tests/timing.py` exercise the offline file in Chrome and WebKit.

## September sources

After rebuilding the outline, run `node tools/january-reader.mjs --september` to regenerate [september.html](../september.html). Each `film.option` refers to a [September story number](checks/september-story-options.md). The generator checks the running order and rounded storyboard times against the [music cues](../art/september/cues.json). Jump buttons use the full precision of each bar’s start time.

## Closing December

The current edition covers events through December 29. AI News Daily reports the previous day, so that is the December 30 edition. To add a later story or a correction, refresh the archive and illustrations, and update the cutoff in `catalogue.py` and the coverage notes in `documents.py` and `reader/template.html`. When the local index at `working/research/2026.sqlite` is available, the outline build also checks each cited AATF item against its edition and feed.
