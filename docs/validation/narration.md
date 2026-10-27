# Complete audiobook verification — release 1.5.0

Date: 2026-10-27. This replaces the on-demand browser synthesis in release 1.4.0.

## Complete artifacts

All nine original chapters and all nine plain-English chapters are committed as finished, seekable MP3s. Michael (`am_michael`) narrates both versions. Every chapter is one file; the player never starts an inference worker or downloads model weights. The previous browser runtime and opening-only previews have been removed.

The manifest contains 3,220 source-matched entries: 1,609 paragraphs plus the Chapter IX childhood schedule, in each version. Preparation verifies reconstruction of normalized source text before synthesis. The input to every utterance stays within 340 phoneme tokens; the model's context is never silently overfilled. Short neighboring dialogue can share an utterance. Excess boundary silence is trimmed before offline joining and MP3 encoding.

The manifest records audio byte counts and SHA-256, source-text SHA-256 per paragraph, durations, and continuous paragraph timelines. Model/config/voice checksums and authoring settings are in `data/audiobook-source.json`. The assembler and normal build reject incomplete or mismatched tracks. Partial audio is never deployed.

| Chapter | Original | Plain English |
| --- | ---: | ---: |
| 1 | 36:22 | 40:21 |
| 2 | 26:04 | 20:47 |
| 3 | 36:01 | 27:04 |
| 4 | 33:30 | 27:17 |
| 5 | 25:51 | 20:35 |
| 6 | 25:06 | 19:58 |
| 7 | 53:42 | 46:54 |
| 8 | 27:03 | 19:45 |
| 9 | 31:01 | 24:07 |

## File and automated checks

- All 18 MP3s were fully decoded with ffmpeg; all are 24 kHz mono MP3. Byte counts and SHA-256 match the manifest. See `audiobook-files.json` for per-file decoding and silence-scan results.
- The silence scan uses a −45 dB threshold and flags runs over one second. It detects large encoding/join gaps; it is not a subjective narration-quality review.
- The 31 automated tests pass, including all chapter/source/audio coverage, exact file hashes, continuous paragraph timelines, seek boundaries, automatic next-chapter selection, Chapter IX's extra table, saved preferences, and real service-worker offline 206/416 responses.
- Existing source, adaptations, relationships, practice sets, bookmarks, saved words, and progress tests pass. Normal builds require no speech-generation dependencies.

## Browser checks

Verified in the Codex in-app browser on macOS:

- Chapter 1’s original MP3 plays across paragraph boundaries without changing its media source; long paragraphs remain within that same chapter file.
- The chapter timeline seeks through the full downloaded MP3. Seeking near the end of Chapter 1 leads automatically to Chapter 2, with the next full chapter already prepared.
- Pause/resume, saved position after refresh, 1.25× speed, previous/next chapters, rapid chapter switching, source-version selection, and paragraph seeking work.
- Turning off Auto-continue stops at the passage boundary. It is on by default. Follow text can be controlled separately and preserves focus in the player.
- Audio continues while opening Practice or changing the reading layout. All nine direct chapter links remain available.
- Save all 9 chapters offline completes for the original edition. With the local HTTP server stopped, the reader reopens and resumes a downloaded chapter from a blob URL without network access.
- The MP3 downloaded through the visible download link matches the manifest’s complete byte count and SHA-256.
- Widths 320, 390, 768, and 1024 pixels have no horizontal page overflow; chapter links and playback controls remain visible.

After the user requested quiet testing, further browser playback checks use Mute audio first and verify `audio.muted === true`. No later checks deliberately produce sound. File decoding and model generation do not play audio to speakers.

## Practical limits

Paragraph timings come from model token durations and are approximate; they are not independently forced-aligned word timings. Input coverage and file integrity do not prove perfect pronunciation or a word-for-word audio transcription. No independent human listening review is claimed. AI pronunciation and prosody can vary.

Unsaved audio still depends on the connection. Complete cached chapters avoid generation and network waits. Browser storage quotas or cleanup can remove offline files; ordinary MP3 downloads are the durable alternative. Native iOS/Android background playback and lock-screen controls were not tested on physical devices.
