# Practice library verification

Version 1.2.0. Verified October 26, 2026 (America/Los_Angeles).

## Coverage and provenance

- Chapter I retains its original 18 question IDs, options, and answer keys.
- Chapters II–IX each have 12 questions, and 12 synthesis questions connect multiple chapters: 126 in total.
- Six exclusive skill categories cover the full bank: plot (34), characters (25), setting (13), language (9), themes (23), and inference (22).
- The source was imported from Project Gutenberg eBook #64317. The importer verifies that the Chapter I paragraphs exactly match the existing reader. The HTML and extracted-paragraph checksums are recorded in `data/book-source.json`.
- Every question has an English hint, explanation, chapter/skill metadata, four different options, and valid original-paragraph evidence. Single-chapter questions cite only their own chapter. Synthesis questions cite multiple chapters.
- Evidence dialogs include neighboring paragraphs, preserve the current question, and link to the full source chapter.
- Reader paragraphs, adaptations, notes, vocabulary, and old learning-storage keys are retained.

## Automated checks

`npm run build`, syntax checks for the reading and practice scripts, `npm test` (18 tests), and `git diff --check` pass.

Tests verify the full question bank, source checksums, exact evidence text, preserved Chapter I answer keys, chapter and skill filters, the 126-question review, 12-question synthesis review, unique balanced 20-question sampling, subset scoring, independent saved sets, correction of missed questions, malformed saved records, and previous-edition quiz migration.

## Browser checks

Checked against the built site in the in-app desktop browser:

- All nine chapter cards and sidebar entries are present with accurate question counts.
- A full Chapter II round with one deliberately incorrect answer produces 11/12 and lists the correct missed question. Retrying it alone produces a one-question round, and correcting it clears it from the personal missed collection.
- Opening original evidence shows Chapter II source text; closing it returns to the unchanged answer. Refreshing preserves the checked answer and feedback.
- Starting Chapter III, answering a question, switching to Chapter II results, and returning to Chapter III preserves each set independently.
- The comprehensive collection contains all questions, whole-book connections, and mixed review. Mixed review has 20 questions and resumes after refresh.
- The six skill collections show their actual counts and open correctly; the language collection has nine questions.
- All questions opens a 126-question round.
- Selecting Chapter IX through the sidebar opens that chapter. Its evidence dialog shows Chapter IX source text and the sidebar highlights Chapter IX.
- No browser error logs were recorded during these flows.

Responsive frames at 320, 390, 768, and 1024 pixels were checked. The main area, category controls, and top navigation showed no horizontal overflow. The 390-pixel practice library was visually inspected. These are browser layout checks, not physical-device tests.
