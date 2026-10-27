# Gatsby, clearer.

Read closely. Connect the whole story.

[Open the reading companion](https://leozhang8654.github.io/gatsby-chapter-one/) · [Open the practice library](https://leozhang8654.github.io/gatsby-chapter-one/#quiz)

An all-English companion to *The Great Gatsby*: a complete paragraph-aligned reader for **Chapter I**, plus **126 evidence-based practice questions across all nine chapters**.

![The practice library with chapter sets and comprehensive review](docs/screenshots/practice-library.png)

## Choose your practice

The **Practice** tab opens four clearly labeled collections. The chapter sidebar becomes a nine-chapter practice directory while you are practicing.

| Collection | What is included |
| --- | --- |
| **By chapter** | Chapter I: 18 questions. Chapters II–IX: 12 questions each. Each chapter set uses evidence from that chapter only. |
| **Comprehensive** | All 126 questions; 12 whole-book connection questions; or a fresh 20-question mixed review. |
| **By skill** | Plot & close reading; characters & relationships; setting & chronology; vocabulary & language; themes & symbolism; evidence & narration. |
| **Missed questions** | Questions whose most recent answer was incorrect. Correct an answer to remove it from this collection. |

The mixed review selects two questions from each of the nine chapters and two cross-chapter questions. Starting a new mixed round draws a new selection without repeating questions within the round.

Each set has its own saved answers and position. You can switch chapters or skills, refresh, and resume independently. Starting a new round replaces only that set's current round. Original round results remain separate from later corrections in missed-question practice.

After checking an answer, read its English explanation and open the cited original passage in a dialog, with surrounding paragraphs for context. Closing it returns to the same question. You can also open that chapter directly at Project Gutenberg.

Chapter practice stays within its selected chapter. Comprehensive and skill sets cover the whole novel and include later plot details. The parallel reader and character guide continue to cover Chapter I.

## Read and collect

| Tool | What you can do |
| --- | --- |
| **Read** | Compare all 152 original Chapter I paragraphs with plain English across 8 scenes. Switch to either text on its own. |
| **Characters & clues** | Meet 5 Chapter I characters, explore 5 clues, and try 3 written responses with sample answers. |
| **Vocabulary** | Browse and search 284 Chapter I word entries, save useful words, and hide meanings to practice recall. |
| **Bookmarks & progress** | Save passages, return to them from My bookmarks, and mark completed reading scenes. |
| **Search** | Search the original Chapter I, adaptation, notes, and definitions. Select Search or press `/`. |
| **Reading settings** | Toggle English notes, choose one of three text sizes, and switch between light and dark themes. |

Select **Start reading** or **Continue reading**. Tap highlighted words for an English definition and original context; **Save paragraph** bookmarks a passage. On phones, each original paragraph appears above its adaptation, and **Contents** opens the current reading or practice directory.

Reading position, finished scenes, layout, notes, text size, theme, bookmarks, vocabulary, and practice answers stay in the current browser. Previous-edition reading records remain compatible, and saved Chapter I quiz answers migrate into the Chapter I practice set.

![The Chapter I reader and visible study tools](docs/screenshots/reading-tools.png)

## Content and sources

- Chapter I reader: 8 continuous scenes, 152 complete original paragraphs, 152 aligned plain-English adaptations, 82 English notes, and 284 vocabulary entries.
- Practice: 114 chapter questions and 12 cross-chapter synthesis questions, all with four choices, English hints and explanations, a skill category, and original-text references.
- Original: F. Scott Fitzgerald, *The Great Gatsby* (1925), [Project Gutenberg eBook #64317](https://www.gutenberg.org/ebooks/64317), source update dated 2025-01-26. The Chapter I reader was retrieved on 2026-10-24; the nine-chapter evidence source was retrieved on 2026-10-26.
- Transcription by Alex Cabal for Standard Ebooks, based on Project Gutenberg Australia's transcription. The source notice is included in `dist/source-license.txt`.
- The AI-assisted plain-English adaptation is a reading aid, not an original quotation, a word-for-word translation, or a plot summary. Original Chapter I wording, punctuation, italics, and adaptations are unchanged by the practice expansion.
- English notes distinguish language explanations, background context, and literary interpretations. The Chapter I reader and guide do not reveal later chapters. The practice library identifies whole-book collections explicitly.
- Original-source paragraph numbers are local to each chapter and are not printed page numbers. Decorative breaks and non-paragraph layout elements are excluded from numbering.
- Practice questions are original study aids, not a teacher's actual test. Interpretations are presented as text-supported readings, and claims or rumors are attributed to their speakers.

## Run locally

This is a static website with no front-end framework or third-party runtime dependencies. Requires Python 3 and Node.js 20 or later. No npm dependency installation is needed.

```sh
npm run build
npm test
npm start
```

Open [the local site](http://127.0.0.1:4173/). You can also open `dist/index.html` directly; a local server gives more consistent browser storage.

| File | Purpose |
| --- | --- |
| `data/chapter-one.json` | Original Chapter I, adaptations, English notes, and definitions |
| `data/sections.json` | The eight Chapter I reading scenes |
| `data/study.json` | Chapter I characters, clues, written responses, and the preserved original 18 questions |
| `data/practice.json` | Nine chapter descriptions, six skills, and 108 additional questions |
| `data/book-source.json` | Imported original paragraphs for all nine chapters and source checksums |
| `data/source.json` | Reader edition, version, and original Chapter I checksum |
| `scripts/import_book.py` | Import the established Gutenberg HTML edition, checking that Chapter I still matches |
| `scripts/build.py` | Validate sources and questions; generate reading and practice bundles |
| `dist/practice.js` | Practice selection, scoring, saved-state validation, and migration |
| `dist/practice-ui.js` | Practice library, independently saved sets, feedback, and evidence dialogs |
| `dist/` | The complete site, ready for static hosting |

After editing data, rebuild and commit both source and generated files. The build checks every evidence reference, the full-book paragraph checksum, chapter-only question boundaries, and the unchanged original Chapter I checksum. Updating an original-source edition requires reviewing the text differences before changing checksums.

## Publish and verify

Pushing `main` triggers GitHub Actions to rebuild, check JavaScript syntax, run tests, compare all generated bundles with committed files, and publish that exact commit to GitHub Pages. Pages must use GitHub Actions as its publishing source.

The 18 automated tests cover source integrity, evidence, all chapter and skill scopes, comprehensive review, balanced mixed sampling, scoring, independent progress, corrupted state, previous-edition migration, English content, reading search, and vocabulary compatibility.

Browser checks cover a full chapter round, incorrect-answer feedback, source dialogs, refresh continuation, targeted missed-question correction, independent chapter progress, chapter navigation, comprehensive and skill entries, mixed-review continuation, and responsive layouts. See [practice verification](docs/validation/practice-library.md).

## Privacy and license

Study records stay in browser localStorage. They are not uploaded or synchronized across browsers. There are no accounts, analytics, or online AI calls. Google Fonts supplies typefaces with system-font fallbacks; the hosting platform processes normal web requests.

Website code and newly created supporting content use the MIT license. See the source notice for the original novel and transcription. The MIT license does not claim exclusive rights to the public-domain original.
