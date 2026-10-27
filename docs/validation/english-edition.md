# English edition verification

Version: 1.1.0. Verified on October 26, 2026 (America/Los_Angeles).

## Content

- Every interface label, accessible name, scene description, reading note, vocabulary definition, study card, hint, and answer explanation is in English.
- All 152 original paragraphs, original HTML, and plain-English adaptations match the previous edition exactly. The original SHA-256 is unchanged.
- All 284 vocabulary entries, note records, source references, 18 quiz questions, and their answer keys are retained.
- Existing browser-storage keys and record formats are unchanged.

## Automated checks

`npm run build`, JavaScript syntax checks, `npm test` (7 tests), and `git diff --check` pass. The tests cover source integrity, scene ranges, evidence references, scoring, malformed saved state, search, English-only content, and existing-record compatibility.

## Browser verification

Checked in the in-app desktop browser against the built static site:

- Homepage: all four study-tool cards, labeled Search and theme controls, and reading actions are visible.
- Word lookup: the sample word opens an English definition and original context; saving updates the vocabulary list.
- Vocabulary: hiding and revealing meanings works; the complete 284-entry glossary can be filtered by word or definition.
- Search: a phrase from the last paragraph finds and opens paragraph 152.
- Bookmarks: saving a paragraph changes its visible label to Saved and adds it to My bookmarks; it remains accessible in original-only mode.
- Reading: original-only layout, notes toggle, larger text, and dark mode work and survive refresh.
- Quiz: one complete round produces 17/18 with the deliberately missed question correctly listed; retrying that question alone produces 1/1. Correct and incorrect feedback, English explanations, evidence links, and refresh continuation work.
- Study guide: character and clue cards render; expanding a written-response question reveals its English sample and explanation.
- Returning to Read shows the overview, while Continue reading opens the saved passage.
- No browser error logs were recorded during the flows above.

Responsive layouts were rendered inside browser frames at 320, 390, 768, and 1024 pixels. Navigation, main content, and the reading toolbar had matching client and scroll widths, with no horizontal overflow in those regions. The 390-pixel layout was visually inspected in light and dark themes. These are browser layout checks, not physical-phone tests.

The screenshot in `docs/screenshots/reading-tools.png` shows the desktop reading overview.
