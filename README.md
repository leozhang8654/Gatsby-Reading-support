# Gatsby, clearer.

The original story. A little easier to understand.

[Open the reading companion](https://leozhang8654.github.io/gatsby-chapter-one/)

![The all-English reading companion with visible study tools](docs/screenshots/reading-tools.png)

An all-English companion to **Chapter I of *The Great Gatsby***: the complete original text alongside a paragraph-by-paragraph plain-English adaptation, English reading notes, vocabulary, and evidence-based practice.

## Find your way around

The main navigation and four tool cards on the reading page make the study tools visible from the start. Search and the color theme have text labels, and every paragraph has a visible **Save paragraph** button.

| Tool | What you can do |
| --- | --- |
| **Read** | Compare all 152 original paragraphs with plain English across 8 scenes. Switch to either text on its own. |
| **Characters & clues** | Meet 5 characters, explore 5 clues, and try 3 written responses with sample answers. |
| **Practice quiz** | Answer 18 questions, read English explanations, jump to source passages, and retry missed questions. |
| **Vocabulary** | Browse and search all 284 word entries. Open a definition in context, save it, and hide meanings to practice recall. |
| **Bookmarks & progress** | Save passages, reopen them from My bookmarks, and mark each finished scene as read. |
| **Search** | Search the entire original, adaptation, notes, and definitions. Select Search or press `/`. |
| **Reading settings** | Toggle English notes, choose one of three text sizes, and switch between light and dark themes. |

## Start reading

1. Select **Start reading**, or **Continue reading** if you already have a saved place.
2. Read the original and compare it with the plain-English paragraph when needed. On phones, each original paragraph appears above its adaptation.
3. Select a highlighted word to see its English definition and original sentence. Choose **Save to my vocabulary** to practice it later. The **Try “vulnerable”** button demonstrates word lookup.
4. Use **Save paragraph** to bookmark a passage. Open **My bookmarks** from the chapter sidebar, the reading toolbar, or the tool card.
5. At the end of a scene, select **Mark read & continue**. Use **Contents** on smaller screens to navigate the eight scenes.
6. After reading, explore the study guide and take the quiz. Evidence links return directly to the original paragraph, and your quiz remains available when you return.

Reading position, finished scenes, layout, notes, text size, theme, bookmarks, vocabulary, and quiz answers are saved in the current browser. Existing records from the previous edition remain compatible.

## Content and sources

- Chapter I only: 8 continuous scenes, 152 complete original paragraphs, 152 aligned adaptations, and 284 vocabulary entries.
- Original: F. Scott Fitzgerald, *The Great Gatsby* (1925), from [Project Gutenberg eBook #64317](https://www.gutenberg.org/ebooks/64317), source update dated 2025-01-26, retrieved 2026-10-24.
- Transcription by Alex Cabal for Standard Ebooks, based on Project Gutenberg Australia's transcription. The source notice is included in `dist/source-license.txt`.
- The AI-assisted plain-English adaptation is a reading aid, not an original quotation, a word-for-word translation, or a plot summary. It preserves paragraph order, events, speakers, and uncertainty.
- English notes distinguish language explanations, background context, and literary interpretations. Character cards, notes, and review material do not reveal information from later chapters.
- Original wording, punctuation, and italics are preserved. HTML whitespace is normalized, and decorative section breaks are not counted as paragraphs. Site paragraph numbers are not printed page numbers.
- The original practice quiz includes 15 comprehension questions and 3 clearly labeled evidence-and-interpretation questions. It does not reproduce a teacher's actual test. Interpretations give a reading supported by the chapter.

## Run locally

This is a static website without a front-end framework or third-party runtime dependencies. Open `dist/index.html` directly, or use the local server for consistent browser storage.

Requires Python 3 and Node.js 20 or later. No npm dependency installation is needed.

```sh
npm run build
npm test
npm start
```

Open [the local reader](http://127.0.0.1:4173/).

| File | Purpose |
| --- | --- |
| `data/chapter-one.json` | Original text, adaptations, English notes, and definitions |
| `data/sections.json` | The eight scenes and their continuous paragraph ranges |
| `data/study.json` | Characters, clues, short answers, and quiz questions with evidence |
| `data/source.json` | Source edition, version, and original-text SHA-256 |
| `scripts/build.py` | Validate content and generate the content bundle and script-free original page |
| `dist/` | The complete site, ready for static hosting |

After editing content, rebuild and commit both source data and generated files. If deliberately changing the source edition, review every original-text difference before updating the checksum.

## Publish and verify

Pushing `main` triggers GitHub Actions to rebuild, verify content and scoring, compare generated files with the committed versions, and deploy that exact commit's `dist/` to GitHub Pages. Pages must use GitHub Actions as its publishing source.

Automated checks cover original-text integrity, continuous scenes, vocabulary locations, evidence references, quiz scoring, missed-question rounds, malformed saved records, full-chapter search, the English-only interface and content, and compatibility with existing saved progress.

Browser checks cover visible tool cards, all study views, word lookup, glossary search, vocabulary practice, bookmarks, reading layouts, settings, quiz feedback, evidence links, refresh persistence, and phone layouts.

## Privacy and license

Study records stay in browser localStorage. They are not uploaded or synchronized across browsers. There are no accounts, analytics, or online AI calls. Google Fonts supplies the typefaces, with system-font fallbacks. The hosting platform processes normal web requests.

Website code and newly created supporting content use the MIT license. See the source notice for the original novel and transcription. The MIT license does not claim exclusive rights to the public-domain original.
