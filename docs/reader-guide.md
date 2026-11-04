# Reader guide

[← Project overview](../README.md) · [Open the website](https://leo-zhang-source.github.io/Gatsby-Reading-support/)

Detailed help for reading, listening, and using the study tools.

## Read any chapter

Chapters 1–9 are listed as direct buttons in the sidebar and as chapter cards on the home page. On phones, open Contents to see the same nine individual chapter buttons. Click any chapter to start reading it. The complete chapter cards also appear before the study tools. Every chapter has a continuous set of scenes, original text, a paragraph-aligned reading aid, and a direct link to its practice set.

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

Switch between side-by-side, original-only, and plain-English-only layouts. **Notes off** hides both reading notes and inline vocabulary highlights/definition buttons, leaving the original text and formatting intact. Notes on restores both. The preference is saved and applies across chapters. On phones, each reading block shows the original above its adaptation. Consecutive dialogue turns and short connecting narration share a paragraph block, with normal line breaks and aligned columns on wider screens. Small paragraph numbers open each turn’s Listen and Save controls, so short replies do not repeat large cards or toolbars. Source paragraph numbers, evidence links, bookmarks, and audio timings stay unchanged. Poems, songs, letters, italics, and Gatsby’s childhood schedule are retained in the original; the schedule also has a plain-English counterpart. Short passages that are already clear retain the original wording and are explicitly labeled.

Search now covers the **whole book**, both English versions, notes, and vocabulary. Results and bookmarks display chapter-local paragraph references. Reading progress tracks the whole novel and the selected chapter. The glossary offers **342 source-checked definitions**, including selected terms from every chapter. Save words, open their context, and hide meanings to practise recall.

The first chapter’s original text, adaptations, definitions, paragraph IDs, and eight scene positions remain compatible with the earlier edition. Existing bookmarks, saved words, reading settings, and progress remain valid. Other chapters have unique internal IDs, so identical local paragraph numbers never collide.

A readable [complete original edition without JavaScript](https://leo-zhang-source.github.io/Gatsby-Reading-support/book-original.html) is also included. Chapter links such as `#chapter/9/110` open a particular paragraph in the parallel reader; existing `#read/…` links still work.

![All nine chapters are available in the reader](screenshots/reading-tools.png)

![Dialogue flows inside a shared reading paragraph](screenshots/dialogue-reading.png)

## Listen to the complete book

**Every chapter is already generated: 18 finished tracks, about 9 hours across both text versions.** The original and plain-English versions each have nine complete chapter MP3s, narrated by **Michael**, the American English male preset in [Kokoro-82M v1.0](https://huggingface.co/hexgrad/Kokoro-82M). Visitors play finished audio with no voice-model download, speech generation, or speech API key.

Select **Listen to the book** on the home page or **Play Chapter** in the compact reading toolbar. Audio options contains Resume listening, mute, and offline downloads. The introductory reading/audio cards and sticky chapter strip have been removed to keep the reading area clear. **Auto-continue is on by default**: playback runs through paragraphs and into the next chapter in the same text version. The next complete chapter downloads ahead while the current chapter plays. Long paragraphs remain part of one chapter file, so there are no speech-generation waits between their parts. Ordinary streaming can still buffer on a slow connection.

Every paragraph has **Listen from here** buttons for the original and plain-English text. These seek within the finished chapter. The fixed player includes a chapter timeline, previous/next chapter, restart, pause/resume, stop, 0.75×–1.5× speed, Auto-continue, Follow text, and Mute. Audio keeps playing when browsing study tabs or changing the reading layout. The current passage highlights as it plays, including the Chapter IX childhood schedule. Listening position, speed, and preferences are saved in this browser; **Resume listening** returns to the saved place.

Use **Download MP3** for an ordinary chapter file, **Save this chapter offline**, or **Save all 9 chapters offline** for the chosen text version. The whole-book offline button saves nine separate complete tracks with visible progress and cancellation. Finished chapters are retained if a download is interrupted; retry skips completed files. Save both text versions by selecting each version in turn. Wait for the saved confirmation before going offline.

Complete MP3 downloads are checked against the manifest’s size and SHA-256. The audio cache has a 512 MiB budget: explicit offline saves are protected from automatic eviction, while older prefetched chapters can be replaced. A service worker saves the reader shell and serves byte ranges from downloaded audio, allowing offline reload and seeking. Browser quota restrictions, private browsing, or clearing site data can remove offline files. **Download MP3** keeps a copy outside browser storage.

The audio is AI-generated with a preset male voice. Source, model and voice checksums, preparation settings, and paragraph timing information are recorded in [audio provenance](../data/audiobook-source.json), the [audio manifest](../dist/audiobook-manifest.json), and [voice credits](https://leo-zhang-source.github.io/Gatsby-Reading-support/voice-credits.html). Paragraph timings come from the speech model’s token durations and are approximate; the MP3 itself is continuous. See [audiobook verification](validation/narration.md).

![Compact chapter playback and offline download options](screenshots/audiobook-library.png)

## Read with a chapter guide

Open **Reading guide** in the main navigation, the home-page feature card, or **Chapter guide** beside the current chapter’s title. Chapters 1–9 are listed directly. Each chapter offers a reading focus, three original discussion prompts with optional interpretation notes, and three words or allusions explained in context: **27 prompts and 27 context entries** in total.

Every prompt and context entry links to the exact original paragraph. The guides cite their own chapter only; discussion notes stay closed until opened. **Whole-book review** explicitly includes spoilers and brings together four questions about class, desire, narration, and recurring images, with a direct link to the existing whole-book practice set.

Historical and literary background links are separate from suggested interpretations. The guide uses original wording and public references, and has no course schedule, due dates, grading requirements, private document links, or account dependency. See [reading-guide verification](validation/reading-guide.md).

![The chapter reading guide](screenshots/reading-guide.png)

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

Chapter practice stays within its chapter; comprehensive and skill sets include later plot details. Questions are self-study aids.

![The categorized practice library](screenshots/practice-library.png)

## Content and sources

The original novel is F. Scott Fitzgerald’s *The Great Gatsby* (1925), [Project Gutenberg eBook #64317](https://www.gutenberg.org/ebooks/64317), source update 2025-01-26. Chapter I was retrieved on 2026-10-24; the full source was retrieved on 2026-10-26. Transcription by Alex Cabal for Standard Ebooks, based on Project Gutenberg Australia’s transcription. See `dist/source-license.txt`.

The AI-assisted plain-English text is a paragraph-level reading aid, not an original quotation or word-for-word translation. It simplifies difficult passages, retaining original short passages where already clear. English notes identify language, context, and interpretations. The adaptation is not a substitute for checking Fitzgerald’s wording.

Paragraph numbers restart in each chapter and are not printed page numbers. Decorative separators do not receive paragraph numbers. The Chapter IX schedule is retained as a separate table after paragraph 110, preserving all existing question references. Original text is public domain in the USA; other editions can differ in punctuation and paragraph breaks.

## Privacy and license

Study records stay in this browser’s localStorage and are not uploaded or synchronized. No accounts, analytics, or online AI calls. Google Fonts supplies typefaces with system-font fallbacks; hosting processes normal web requests.

The reader’s own code and new supporting content use the MIT license. Upstream model and authoring libraries retain the licenses listed in the voice credits. See the source notice for the public-domain original and transcription. The MIT license does not claim exclusive rights to the novel.
