# Paragraph narration verification

Release: 1.4.0. Date: 2026-10-26.

## Research and selected voice

Reviewed the official Kokoro model card, voice list, Kokoro.js README, ONNX model card, and Chatterbox browser project. Selected Kokoro-82M v1.0 / `am_michael` (American English, male) because it provides a fixed English narrator in the existing static site without a paid endpoint or API key. This is a preset voice; no person’s voice was cloned for this site.

- Model: https://huggingface.co/hexgrad/Kokoro-82M
- Official voices: https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md
- Browser runtime: https://github.com/hexgrad/kokoro/tree/main/kokoro.js
- ONNX conversion: https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX

The 92.4 MB q8 model is loaded only on demand. Browser runtime files are self-hosted and pinned by checksum; model and voice files come from Hugging Face. All new interface text remains English.

## Automated validation

29 tests pass. The narration tests cover all 3,218 original/plain-English inputs across nine chapters: nonempty chunks, bounded model inputs, exact reconstruction of normalized source through the final word, numbers and quotations, safe speed choices, male voice selection, stale-result rejection, chapter-local labels, preview checksums, and spoken schedule times. Prior source, practice, and saved-record tests continue to pass.

The normal build verifies the browser library and its exact WASM/glue pairing. An initial runtime mismatch was caught during browser testing (`OrtGetInputOutputMetadata`); replacing the generic ONNX 1.21 files with the exact assets distributed in Transformers.js 3.5.1 fixed it. These matching files are recorded in `dist/vendor/provenance.json` and validated in each build.

Prepared the first original and plain-English paragraph of each chapter: 18 MP3 clips, using Michael at 0.95 synthesis speed. The rest of the book is synthesized on demand. Prepared clips are indexed by exact normalized text hash.

## Browser playback checks

Checked the actual generated audio element and visible player in the Codex in-app browser:

- Chapter I paragraph 2: loaded the real model, generated speech, played through to completion; audio duration 10.525 s.
- Chapter I paragraph 3: generated all six parts; paused during preparation and confirmed playback stayed paused. Resumed at 1.5×, observed progression through the parts and “Paragraph complete” with six of six completed. Refreshed and replayed directly from the complete audio cache.
- Replay restarted from part one. Pause stopped audio time advancement. Speed selection changed the actual audio element’s playback rate.
- Switching to Relationships while replaying stopped the audio, removed its source, and closed the player.
- Chapter IX schedule exposes both narration buttons. Stopping it and choosing paragraph 163 left only the new passage selected; the old job did not take over the player.
- A 390 px frame played the prepared original opening and paused successfully, with all player controls visible inside the frame. The player width matched its container and did not overflow.

## Limits of the evidence

These checks confirm real generation, playback, control behavior, input coverage, and the tested layout. They do not establish a universal audiobook-quality rating or an independent listening review. AI pronunciation and literary delivery can vary. Generation speed depends on the device, and slower devices may need to buffer between parts. Current Safari, Chrome, Edge, and Firefox are target browsers; the checks above do not claim native device testing across that entire set.
