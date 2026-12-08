# Liuli 流利 — طريقك إلى الطلاقة · Your journey to fluency

موقع غير تجاري لتعلّم الصينية بالعربي (مع واجهة إنجليزية)، على منهج HSK 3.0.
فيه ثلاث مستويات (HSK 1–3)، ٤٨ درس، فلاش كاردز، محفوظات، وبحث في مقاطع يوتيوب حقيقية عن طريق YouGlish.

A non-commercial site for learning Chinese in Arabic (with an English interface), following HSK 3.0:
three levels, 48 lessons, flashcards, saved items, and real YouTube clips via YouGlish.

## How it's built

- `src/*.dc.html` — the pages, designed on a Claude design canvas.
- `dc.js` — a small runtime written for this site that renders those pages in the browser.
- `*.dc.html` and `index.html` at the top level — one short page per screen that loads its source through `dc.js`.
- `i18n/ar.json`, `i18n/en.json` — all interface text.
- `audio/b/*.json` — word recordings, packed into 64 bundles.

## Sources and licences

- Word and syllable recordings: [Audio-CMN](https://github.com/hugolpz/audio-cmn) (voices: Yue Tan, Chen Wang), CC BY-SA. Original files, unmodified, packed as base64. See `audio/CREDITS.txt`.
- Example sentences (text only): AISHELL-3, Apache-2.0, picked through [Mandarin Sentence Audio](https://github.com/fbngrm/mandarin-sentence-audio).
- Lesson order, vocabulary and grammar points follow 新HSK教程 1–3. Dialogues and explanations are original.
- Video clips: YouTube, through the YouGlish widget. Use is subject to the YouTube Terms of Service and the Google Privacy Policy.
