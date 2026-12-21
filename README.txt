MANDARIN QUEST — starter Android-friendly web app

CONTENTS
- index.html: app interface and learning games
- vocabulary.json: starter vocabulary from your Pleco export
- manifest.webmanifest and sw.js: install/offline support

TO TRY IT
1. Extract the ZIP.
2. For a quick preview, open index.html in a desktop browser.
3. For Android installation as an app, publish the folder to an HTTPS static host (for example, a private static site), then open that URL in Chrome on Android and choose Install app / Add to Home screen.
   Service workers and PWA installation require HTTPS (localhost is the development exception).

FEATURES IN THIS STARTER
- Flashcard reveal and self-rating
- Multiple-choice vocabulary challenge, both directions
- Vocabulary library and manual word entry
- Basic TSV/CSV/JSON import and JSON export
- Local device progress storage
- Starter spaced review intervals

NOTE
This is a first working prototype, not a Pleco account sync. The provided Pleco export is included as starter vocabulary. Back up using Export regularly; browser data can be cleared by Android/browser storage cleanup.
