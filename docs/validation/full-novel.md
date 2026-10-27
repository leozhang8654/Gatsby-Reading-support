# Full-novel reader and relationships verification

Version: 1.3.0. Date: 2026-10-26.

## Automated checks

`python3 scripts/build.py` and `node --test tests/*.test.mjs`: 21 tests pass. JavaScript syntax checks pass for the reader, shared core, relationship guide, practice engine, and practice UI.

- All 1,609 original paragraphs match the full-source checksum. Chapter I’s original checksum and approved adaptations remain unchanged.
- Chapter counts: 152, 137, 171, 170, 153, 135, 415, 113, 163. Local IDs restart at one; unique global IDs preserve existing saves.
- All nine chapters have aligned reading aids and continuous scenes. New long paragraphs have authored simplified counterparts; unchanged short passages are labeled already clear.
- 342 vocabulary entries occur in their cited source paragraphs.
- 16 people, 23 unique connections, five categories, and every evidence reference validate.
- Verse breaks, letters, and all seven rows of the Chapter IX schedule are included. The schedule follows local paragraph 110 and does not shift existing evidence numbering.
- All 126 practice questions and legacy question IDs remain valid.

## Browser checks

Checked in the Codex in-app browser against the locally served release files:

- Switched through all nine chapters using the reader selector. Each showed its chapter heading, correct scene count, and aligned paragraphs.
- Read Chapter IX paragraph 163 in both versions; inspected the original and plain-English childhood schedule.
- Selected Everyone: 23 cards. Family: seven; romance: three; friends/social ties: six; business/mentorship: four; conflict/consequences: three.
- Selected Henry Gatz on the map and confirmed the father–son connection. Selected Daisy and confirmed her three family connections.
- Opened a relationship’s source dialog, then opened the cited paragraph in the parallel reader. Chapter-local references resolved correctly.
- Saved Chapter II paragraph 1 and Chapter IX paragraph 163. Both remained correctly labeled after refresh. No local-ID collision.
- Searched “borne back ceaselessly”: one result, Chapter IX paragraph 163; selecting it focused the correct passage.
- Opened Chapter IX practice from the chapter reader, checked an answer, and opened its original evidence. The question and saved answer remained intact after closing the dialog.
- No browser error or warning logs during these checks.
- At 320, 390, 768, and 1024 px, reading and relationship page content stayed within the main container. The schedule fit at every width. On phones, only the map has intentional internal horizontal scrolling.
- Visually inspected the 320 px relationship controls and stacked original/plain-English reading. Both remained readable, with visible labels and actions.

## Scope

These checks establish source coverage, alignment, interaction behavior, and layout in the tested browser. Literary simplifications and relationship descriptions are editorial reading aids; this report does not claim independent scholarly review.
