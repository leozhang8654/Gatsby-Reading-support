# Development & verification

[← Project overview](../README.md) · [Reader guide](reader-guide.md)

Run the following commands from the repository root. Normal builds use the committed text and audio files.

## Run locally

Static HTML, CSS, and JavaScript with no front-end framework or dependency installation required for normal builds. Requires Python 3 and Node.js 20 or later. No dependency installation is needed.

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
| `dist/audiobook-core.js`, `narration.js`, `sw.js` | Chapter seeking, continuous playback, verified downloads, and offline support |
| `dist/audio/books/`, `dist/audiobook-manifest.json` | All 18 finished chapter tracks and exact text/audio checksums |
| `data/audiobook-source.json`, `dist/vendor/licenses/` | Authoring provenance and upstream license notices |
| `dist/relationships.js` | Interactive map, character focus, category filters, and evidence cards |
| `dist/practice.js` | Question selection, scoring, saved-state validation, and migration |
| `dist/practice-ui.js` | Practice library, feedback, and shared evidence dialog |
| `dist/` | Complete site ready for static hosting |

After editing source data, rebuild and commit generated files too. The build verifies all 1,609 paragraphs, aligned adaptations, continuous scenes, exact source checksums, source HTML wording, vocabulary occurrences, and evidence references. The original Chapter I checksum is independently retained.

### Regenerate the complete audiobook (authoring only)

Normal builds use the committed finished MP3s and do not install machine-learning packages. Regeneration runs separately on Apple Silicon with Python 3.13, MLX Audio 0.6.2, MLX 0.32.4, Kokoro.js 1.2.1, and `ffmpeg`. Download the three checksum-listed model/config/voice files from the official [MLX model repository](https://huggingface.co/mlx-community/Kokoro-82M-bf16) into `work/audiobook-model/` (preserving the `voices/` subdirectory). Install Kokoro.js into an ignored authoring directory:

```sh
npm install --prefix work/narration --ignore-scripts kokoro-js@1.2.1 @huggingface/transformers@3.8.1
node scripts/prepare_audiobook.mjs work/narration
```

The preparer preserves all source words, verifies normalized-text reconstruction, bounds phoneme blocks below the model context limit, and groups short dialogue for prosody. It writes ignored authoring inputs in `work/`. The renderer stores resumable PCM blocks in a user-chosen cache directory, trims excess boundary silence, joins blocks offline, and encodes one seekable MP3 per chapter. Use an external disk for the multi-gigabyte PCM cache:

```sh
python scripts/render_audiobook.py --kind original --cache-root /path/to/audiobook-cache
python scripts/render_audiobook.py --kind modern --cache-root /path/to/audiobook-cache
python scripts/assemble_audiobook.py
npm run build
npm test
```

An optional `--cache-host your-ssh-alias` runs the cache helper over SSH; copy `scripts/nas_audiobook_store.py` to the remote cache root as `store.py` first. No private host or storage path is part of the site. Chapter records are resumable, and the assembler refuses to publish an incomplete book. Keep generation outputs out of a deployment until all 18 tracks validate.

## Publish and verify

A push to `main` runs GitHub Actions: rebuild, check JavaScript syntax, run 39 automated tests, compare generated files, and publish that commit to GitHub Pages. Pages uses GitHub Actions as the publishing source.

Tests cover dialogue grouping without lost or reordered paragraphs, verse/table boundaries, all 18 complete MP3 checksums, exact audio-to-text coverage, paragraph timelines, chapter progression, offline byte-range responses, continuous-listening defaults, safe playback speeds, complete source integrity, all chapter boundaries, adaptation coverage, original table/verse/letters, relationships and citations, old reading-record compatibility, distinct cross-chapter bookmarks, whole-book search, chapter-only practice, balanced mixed review, scoring, independent progress, and saved-answer migration.

**For browser playback checks, select Mute audio before starting and verify that the audio element is muted. Never run audible tests without the user asking.**

Browser checks cover all nine chapter buttons in Contents, Notes off/on with vocabulary suppression and restoration, the last paragraph, the schedule, five relationship filters, map selection, evidence-to-reader navigation, cross-chapter bookmarks after refresh, whole-book search, corresponding chapter practice, and widths of 320, 390, 768, and 1024 pixels. See [full-novel verification](validation/full-novel.md) and [practice verification](validation/practice-library.md).

