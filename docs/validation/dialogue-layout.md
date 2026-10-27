# Dialogue layout verification — release 1.5.3

Consecutive spoken turns share a two-column reading block with the surrounding prose. Short narrative links stay with their conversation. Line breaks preserve speaker changes; the display groups do not modify the source data or paragraph numbers. Each block has one main toolbar. The small paragraph number beside a continued turn opens its own Listen and Save controls.

Short replies at a scene or size-limit edge attach to adjacent text instead of becoming orphan cards. The reader uses bounded groups and preserves chapter/scene boundaries, poem formatting, and the Chapter IX schedule. Desktop subgrids align corresponding turns across the two columns. On phones, the complete original block comes before its plain-English counterpart.

Verified:

- Chapter I paragraphs 34–41, including the screenshot's 38–41, share one block. Paragraph 38 is a 34-pixel line on the desktop preview, with no individual article border or full toolbar.
- Corresponding turns 35, 38, 39, 40, and 41 have identical top coordinates in the two columns.
- Paragraph 38 can be bookmarked from its small-number menu, reopened from My bookmarks, and removed again without affecting existing bookmarks.
- Original-only and plain-English-only layouts retain the exact paragraph anchors. Plain-English paragraph 38 seeks to its existing 1124.46-second chapter position; the browser played at 1124.66 seconds before pausing. This check was muted.
- Notes off/on still suppresses/restores vocabulary. Existing paragraph IDs, source text, study evidence, and all 18 MP3s are preserved.
- The Chapter IX schedule remains immediately after source paragraph 110, outside the grouped text.
- At 320, 390, 768, and 1024 pixels, the page fits the viewport. At 320 pixels, the paragraph-38 menu stays within the screen and the original/plain-English block each retains all eight turns.
- All 35 tests pass, including grouping coverage for every reading scene, exact paragraph object/order preservation, source formatting and schedule barriers, and all prior audio/content/study tests.

All audio tests were muted and stopped afterward. The grouping changes presentation only; no narration was regenerated.
