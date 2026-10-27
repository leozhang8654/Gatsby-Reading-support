> Historical verification for release 1.4.1. In release 1.5.1, the user requested removal of the sticky chapter strip. All nine chapters remain as individual buttons in Contents and home-page cards. See [compact reader verification](compact-reader.md).

# Direct reading chapter navigation

Version 1.4.1 · 2026-10-26.

Removed both reading chapter dropdowns. Reading now has nine direct buttons in the sidebar and a persistent chapter bar beneath the main tabs. Phone layouts show all nine chapter numbers in one row without horizontal scrolling. The chapter cards appear before the secondary study tools.

Browser checks in the Codex in-app browser:

- Clicked all nine top-bar chapter buttons on desktop; each loaded the corresponding chapter’s first scene and set its current indicator.
- Clicked all nine sidebar buttons; each loaded the corresponding chapter title.
- Clicked all nine chapter numbers in a 320 px frame; the current chapter changed from 1 through 9, with Chapter IX’s first paragraph visible afterward.
- At 320, 390, 768, and 1024 px, all nine chapter buttons fit inside their navigation container. Main content did not overflow horizontally.
- Verified that the paragraph starts below the fixed chapter bar: approximately 190 px on desktop and 211 px in the 320 px layout.
- Confirmed no select controls remain inside the reading view.
- Switching to Practice hides the reading chapter bar and preserves all nine practice sets. Returning to Read restores the chapter buttons.
- No browser errors during these checks.

The existing 29 automated checks pass, covering all source content, saved records, narration input coverage, practice sets, scoring, and source references. Chapter/paragraph IDs and saved learning data remain unchanged. Changed stylesheet, content, and reader script URLs include the release version so an existing browser cache cannot pair the new markup with the old chapter-selector code.
