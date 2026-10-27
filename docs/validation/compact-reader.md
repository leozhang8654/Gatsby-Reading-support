# Compact reader verification — release 1.5.1

The reading-help banner, large audio introduction, and sticky horizontal chapter strip were removed at the user's request. All nine chapters remain individually available in the sidebar/phone Contents menu and home-page cards. Chapter playback, version selection, and MP3 download now use a compact reader toolbar. Resume listening, mute, and offline saves sit in its Audio options menu, closed by default.

Notes off removes inline vocabulary buttons and highlights from the original text, and hides reading notes and adaptation notices. Notes on restores them. This applies across chapters and persists after refresh. Original source HTML, wording, saved words, bookmarks, and the separate Vocabulary collection are preserved.

Verified in the in-app browser:

- The three removed UI elements are absent from the DOM.
- In Chapter I, turning Notes off removes all 34 inline vocabulary buttons and all visible note blocks; the original text before and after is identical.
- Turning Notes on restores vocabulary buttons, and the vulnerable definition dialog opens correctly.
- Notes off persists after refresh and when opening Chapter IX. Its paragraphs have no inline vocabulary buttons.
- On phones, opening Contents shows nine chapter buttons; Chapter IX opens directly and keeps Notes off.
- At 320, 390, 768, and 1024 pixels, the page and Audio options panel remain within the viewport width.
- The relocated chapter-play control works. With audio muted, toggling Notes off/on leaves the same chapter source playing, and pause/stop work.
- The MP3 link, save-current-chapter, and save-all-nine controls remain available. All 18 finished MP3 hashes are unchanged.

The normal build and all 31 existing tests pass. No new audio was generated. Every playback check first verified that the audio element was muted. All test playback was stopped afterward.
