# Gatsby, clearer.

Read closely. Connect the whole story.

[Read the complete novel](https://leozhang8654.github.io/gatsby-chapter-one/) · [Explore character relationships](https://leozhang8654.github.io/gatsby-chapter-one/#review) · [Choose your practice](https://leozhang8654.github.io/gatsby-chapter-one/#quiz)

An all-English companion to *The Great Gatsby*: **all nine chapters, 1,609 aligned original and plain-English paragraphs, a whole-book relationship map, and 126 practice questions**.

![The whole-book character relationship map](docs/screenshots/relationships.png)

## Read any chapter

Choose from nine chapter cards on the reading page, the sidebar chapter selector, or the selector above the reader. Every chapter has a continuous set of scenes, original text, a paragraph-aligned reading aid, and a direct link to its practice set.

| Chapter | Paragraphs | Scenes |
| --- | ---: | ---: |
| I | 152 | 8 |
| II | 137 | 6 |
| III | 171 | 8 |
| IV | 170 | 7 |
| V | 153 | 7 |
| VI | 135 | 6 |
| VII | 415 | 16 |
| VIII | 113 | 8 |
| IX | 163 | 10 |

Switch between side-by-side, original-only, and plain-English-only layouts. On phones, the original appears above its adaptation. Poems, songs, letters, italics, and Gatsby’s childhood schedule are retained in the original; the schedule also has a plain-English counterpart. Short passages that are already clear retain the original wording and are explicitly labeled.

Search now covers the **whole book**, both English versions, notes, and vocabulary. Results and bookmarks display chapter-local paragraph references. Reading progress tracks the whole novel and the selected chapter. The glossary offers **342 source-checked definitions**, including selected terms from every chapter. Save words, open their context, and hide meanings to practise recall.

The first chapter’s original text, adaptations, definitions, paragraph IDs, and eight scene positions remain compatible with the earlier edition. Existing bookmarks, saved words, reading settings, and progress remain valid. Other chapters have unique internal IDs, so identical local paragraph numbers never collide.

A readable [complete original edition without JavaScript](https://leozhang8654.github.io/gatsby-chapter-one/book-original.html) is also included. Chapter links such as `#chapter/9/110` open a particular paragraph in the parallel reader; existing `#read/…` links still work.

![All nine chapters are available in the reader](docs/screenshots/reading-tools.png)

## Follow the whole-book relationships

The **Relationships** tab covers 16 major and supporting characters and 23 connections. Select a name on the map, a main-character button, or the character menu. Explore everyone or filter by:

- Family & marriage
- Romance & affairs
- Friends & social ties
- Business & mentorship
- Conflict & consequences

The colored map highlights the selected connections. Cards explain each relationship and provide original-text evidence with neighboring paragraphs. Open a passage directly in the parallel reader. On small screens, swipe the map sideways; the menus and relationship cards provide the same information without requiring map interaction.

Descriptions distinguish acquaintances from close friends, financial associations from proven criminal claims, and consequences from personal relationships. Rumors and accounts are attributed to their speakers. The guide prominently identifies **whole-book spoilers**, including the ending.

The five original Chapter I clues and three short written-response exercises remain available below the relationship guide.

## Choose your practice

The **Practice** tab has four clearly labeled collections and a nine-chapter sidebar directory.

| Collection | Included |
| --- | --- |
| **By chapter** | Chapter I: 18 questions. Chapters II–IX: 12 each. Each set uses only evidence from its own chapter. |
| **Comprehensive** | All 126 questions; 12 whole-book connection questions; or a fresh 20-question mixed review. |
| **By skill** | Plot & close reading; characters & relationships; setting & chronology; vocabulary & language; themes & symbolism; evidence & narration. |
| **Missed questions** | Questions whose latest answer was incorrect. Correct an answer to remove it from this collection. |

Mixed review selects two questions per chapter and two synthesis questions without repeats within the round. Every set saves its own answers and position. Starting a new round replaces only that set’s round. Checking an answer reveals an explanation and original evidence. Evidence can open in the parallel reader without changing the saved question.

Chapter practice stays within its chapter; comprehensive and skill sets include later plot details. Questions are study aids, not a teacher’s actual test.

![The categorized practice library](docs/screenshots/practice-library.png)

## Content and sources

The original novel is F. Scott Fitzgerald’s *The Great Gatsby* (1925), [Project Gutenberg eBook #64317](https://www.gutenberg.org/ebooks/64317), source update 2025-01-26. Chapter I was retrieved on 2026-10-24; the full source was retrieved on 2026-10-26. Transcription by Alex Cabal for Standard Ebooks, based on Project Gutenberg Australia’s transcription. See `dist/source-license.txt`.

The AI-assisted plain-English text is a paragraph-level reading aid, not an original quotation or word-for-word translation. It simplifies difficult passages, retaining original short passages where already clear. English notes identify language, context, and interpretations. The adaptation is not a substitute for checking Fitzgerald’s wording.

Paragraph numbers restart in each chapter and are not printed page numbers. Decorative separators do not receive paragraph numbers. The Chapter IX schedule is retained as a separate table after paragraph 110, preserving all existing question references. Original text is public domain in the USA; classroom editions can differ in punctuation and paragraph breaks.

## Run locally

Static HTML, CSS, and JavaScript with no third-party runtime dependencies. Requires Python 3 and Node.js 20 or later. No dependency installation is needed.

```sh
npm run build
npm test
npm start
```

Open [the local site](http://127.0.0.1:4173/).

| File | Purpose |
| --- | --- |
| `data/chapter-one.json` | Preserved Chapter I original, adaptation, notes, and definitions |
| `data/reader-adaptations/chapter-*.json` | Aligned reading aids and selected definitions for Chapters II–IX |
| `data/reading-sections.json` | Continuous reading scenes across all nine chapters |
| `data/relationships.json` | People, relationship categories, connections, and evidence |
| `data/book-source.json` | Full original, sanitized source formatting, table, and checksums |
| `data/study.json` | Preserved Chapter I clues, written responses, and 18 original questions |
| `data/practice.json` | Chapter descriptions, six skills, and 108 additional questions |
| `data/source.json` | Version and source checksums |
| `scripts/import_book.py` | Import the established Gutenberg HTML source |
| `scripts/build.py` | Validate data and generate browser bundles and original editions |
| `dist/relationships.js` | Interactive map, character focus, category filters, and evidence cards |
| `dist/practice.js` | Question selection, scoring, saved-state validation, and migration |
| `dist/practice-ui.js` | Practice library, feedback, and shared evidence dialog |
| `dist/` | Complete site ready for static hosting |

After editing source data, rebuild and commit generated files too. The build verifies all 1,609 paragraphs, aligned adaptations, continuous scenes, exact source checksums, source HTML wording, vocabulary occurrences, and evidence references. The original Chapter I checksum is independently retained.

## Publish and verify

A push to `main` runs GitHub Actions: rebuild, check JavaScript syntax, run 21 automated tests, compare generated files, and publish that commit to GitHub Pages. Pages uses GitHub Actions as the publishing source.

Tests cover complete source integrity, all chapter boundaries, adaptation coverage, original table/verse/letters, relationships and citations, old reading-record compatibility, distinct cross-chapter bookmarks, whole-book search, chapter-only practice, balanced mixed review, scoring, independent progress, and saved-answer migration.

Browser checks cover all nine reading selectors, the last paragraph, the schedule, five relationship filters, map selection, evidence-to-reader navigation, cross-chapter bookmarks after refresh, whole-book search, corresponding chapter practice, and widths of 320, 390, 768, and 1024 pixels. See [full-novel verification](docs/validation/full-novel.md) and [practice verification](docs/validation/practice-library.md).

## Privacy and license

Study records stay in this browser’s localStorage and are not uploaded or synchronized. No accounts, analytics, or online AI calls. Google Fonts supplies typefaces with system-font fallbacks; hosting processes normal web requests.

Code and new supporting content use the MIT license. See the source notice for the public-domain original and transcription. The MIT license does not claim exclusive rights to the novel.
