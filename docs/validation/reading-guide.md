# Reading guide · release 1.6.0

The public Reading guide is an independent reading aid. Source review covered a complete-novel PDF, a chapter-question document, and a terminology handout supplied for reference. The reading schedule and assignment instructions were excluded. No private document, class identifier, teacher or student information, course link, or downloaded handout is shipped.

## Content

- All nine chapters have a short focus, three original discussion prompts and three context entries (27 prompts, 27 entries).
- Four whole-book prompts compare source passages across chapters and are labeled as containing all-chapter spoilers.
- Prompts were newly written around close reading rather than copied from the supplied question sheet. Discussion notes offer supported readings; they are hidden until opened.
- Every cited paragraph was checked against the site's complete original. Single-chapter guides cite only their own chapter. Original text, adaptation text, paragraph IDs, practice answers, bookmarks and MP3 files were not rewritten.
- Context entries use new explanations. Public primary texts, institutional archives, and museums are linked in `data/reading-guide.json` and the guide's source section. In particular: the Great War is World War I (1914–1918), the baseball reference is the Black Sox scandal, and Trimalchio is the wealthy freedman in Petronius's banquet narrative. Unsupported or anachronistic handout explanations were not copied.

## Functional verification

- Chapter navigation lists 1–9 directly, alongside whole-book review. Chapter and whole-book routes reload correctly.
- Native disclosure controls start closed and reveal individual interpretation notes.
- A Chapter VII paragraph link opened §263 (global paragraph 1181), with both parallel fragments focused. The chapter-guide action returned to Chapter VII.
- Whole-book review opened the existing `synthesis` practice set with 12 questions; quiz answers were not submitted during this check.
- Widths 320, 390, 768 and 1024 were checked with an iframe harness; no horizontal overflow. All five study-tool labels and all nine guide links remain visible at 320 pixels.
- Notes-off reading behavior and compact dialogue grouping remain in place. Audio remained paused throughout browser verification; no sound was played.
- The 39 automated checks cover source integrity, guide evidence scope, actual context-term wording, closed disclosures, public references, route inputs, saved-state compatibility, complete audio checksums, and existing practice behavior.

`docs/screenshots/reading-guide.png` shows the same guide implementation checked locally before publication. The release is published through the repository's normal verified Pages workflow.
