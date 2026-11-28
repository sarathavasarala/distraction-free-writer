# Agent Guide

## Product

This is a local-first, distraction-free Markdown writing app. Its main job is to let someone write without visual interruption and without losing their work.

The interface deliberately recedes while writing:

- Focus mode dims everything except the current sentence or paragraph.
- Typewriter mode keeps typed text and keyboard navigation centered.
- Clicking an earlier passage must not make the page jump.
- Typing hides the top and bottom bars. A pause does not reveal them.
- `Esc` or the small top reveal area brings the bars back.
- The pin control keeps both bars visible.
- Optional keystroke sounds should be quiet and non-fatiguing.

Data safety is a product requirement, not an implementation detail. Never weaken, defer, or silently bypass saving.

## Stack

- React 19 with plain JavaScript and JSX
- Vite
- Electron for the installable macOS app
- CodeMirror 6 for the editor
- `compromise` for part-of-speech analysis
- Lucide React for icons
- Plain CSS with theme variables
- No backend and no account system

Run the app with:

```bash
npm run dev
```

Run it as a desktop app against the dev server (second terminal):

```bash
npm run app
```

Build the production bundle with:

```bash
npm run build
```

Package an installable macOS app (`.dmg` + `.zip` in `release/`) with:

```bash
npm run dist
```

Every time the app is updated, rebuild the package (`npm run dist`) and reinstall it into `/Applications` so the user's Mac has the latest version (preserving `~/Library/Application Support/Distraction Free Writer`):

```bash
rm -rf "/Applications/Distraction Free Writer.app" && ditto "release/mac-arm64/Distraction Free Writer.app" "/Applications/Distraction Free Writer.app"
```

When pushing updates to `main`, also update the downloadable `.dmg` on the GitHub Release (e.g., `gh release upload v1.0.0 "release/Distraction Free Writer-1.0.0-arm64.dmg" --clobber`).

The Electron shell lives in `electron/main.cjs`. In production it loads `dist/index.html` over `file://`, which is why Vite uses `base: './'`. The packaged app keeps `localStorage`, IndexedDB, and backup-file handles in its own Electron profile (`~/Library/Application Support/Distraction Free Writer`), separate from any browser profile. Verify storage and File System Access backup inside the packaged app, not just the browser.

There is currently no automated test suite. For editor or storage work, use the smallest manual browser check that proves the real behavior, then run the production build.

## Source Map

| Path | Responsibility |
| --- | --- |
| `src/App.jsx` | Owns documents, active document, settings, overlays, save status, shortcuts, and top-level actions. |
| `src/components/Editor.jsx` | Creates CodeMirror, reports content changes, plays sounds, and controls typewriter scrolling. |
| `src/components/cmExtensions.js` | CodeMirror theme, focus-mode decorations, and syntax decorations. |
| `src/components/HeaderToolbar.jsx` | Document title and writing controls. |
| `src/components/FooterStats.jsx` | Save state and live document statistics. |
| `src/components/Sidebar.jsx` | Document list, creation, deletion, search, and text-file import. |
| `src/components/SettingsModal.jsx` | Typography, themes, sound, backup, and recovery controls. |
| `src/components/VersionHistoryModal.jsx` | Lists browser snapshots and restores a selected workspace. |
| `src/components/SyntaxModal.jsx` | Syntax-highlighting settings and part-of-speech counts. |
| `src/utils/storage.js` | Immediate `localStorage` persistence, defaults, import/export helpers. |
| `src/utils/durableStorage.js` | IndexedDB revisions and real-file backup/restore. |
| `src/utils/audio.js` | Sample-based keystroke sound engine (recordings by eklee & qubodup, CC BY 3.0 — credit kept in `SettingsModal.jsx`). |
| `src/utils/nlp.js` | Part-of-speech and weak-phrase analysis. |
| `src/utils/stats.js` | Word, character, sentence, paragraph, and reading-time counts. |
| `src/styles/theme.css` | Theme and layout tokens. |
| `src/styles/app.css` | Application and component styling. |
| `src/styles/fonts.css` | Font-face definitions. |

## Document Model

Documents are objects with this shape:

```js
{
  id: 'doc-...',
  title: 'Untitled',
  content: '',
  createdAt: 'ISO timestamp',
  updatedAt: 'ISO timestamp'
}
```

`App.jsx` keeps the current array in React state. The active document is selected by `activeDocId`.

When changing document behavior, preserve stable IDs and timestamps. A restore replaces the whole workspace, including the active document.

## Saving and Recovery

Saving has three layers:

1. **Immediate browser save:** every edit synchronously writes the complete document array to `localStorage` through `saveDocuments()`.
2. **Browser version history:** after 800 ms without another workspace change, `durableStorage.js` writes a snapshot to IndexedDB. It keeps the latest 100 distinct snapshots.
3. **Disk backup:** after the user chooses a JSON backup file, the same delayed save rewrites that file through the File System Access API.

The footer must report the truth:

- `Saving...`
- `Saved in browser`
- `Saved + backed up`
- `Browser save only` when durable saving fails

Important constraints:

- `localStorage` and IndexedDB can both disappear when site data is cleared.
- The chosen JSON file is the only layer outside browser storage.
- File handles are stored in IndexedDB and may require permission again after a restart.
- File System Access is mainly supported by Chromium browsers. Unsupported browsers still receive immediate browser saves and version history.
- Browser storage is origin-specific. `localhost:3000` and `127.0.0.1:3000` are different stores. Keep one development URL stable.
- Do not replace synchronous `localStorage` saving with only a debounce.
- Do not show a successful backup state before the file write has completed.
- Do not swallow storage errors. Surface an accurate state and log the underlying error.
- Serialize revision writes. React Strict Mode and fast edits can otherwise create duplicate or out-of-order snapshots.
- Validate backup format before replacing current documents.

Never clear browser storage, reset sample data, delete IndexedDB, or overwrite a connected backup file during routine testing against a user's browser profile. Use an isolated browser profile and disposable content.

## Editor Behavior

`Editor.jsx` mounts CodeMirror once. Dynamic settings are read through refs or CodeMirror compartments so the editor does not need to be destroyed and recreated.

Typewriter scrolling follows these rules:

- Recenter after document changes caused by typing.
- Recenter for keyboard selection/navigation.
- Do not recenter for `select.pointer`; clicking text must preserve the current viewport.
- When Typewriter mode is off, do not force scrolling.

The scroller has large vertical padding so the first and last lines can reach the center. Changes to its padding, overflow, selection handling, or scroll effects need real tests at the beginning, middle, and end of a long document.

## Interface Behavior

The app reserves fixed top and bottom bar space, so hiding controls must not move the document.

Default chrome behavior:

- Any editor activity hides both bars unless they are pinned.
- Waiting does not reveal them.
- Mouse movement does not reveal them.
- `Esc` or the top reveal area reveals them.
- Pinning is one preference for both bars and persists in settings.

Keep the writing surface quiet. Avoid notifications, persistent prompts, modal interruptions, or motion that competes with the text. Saving should be visible in the footer when controls are shown but should not interrupt typing.

## Styling

Use existing CSS variables from `theme.css`. Support Day, Sepia, Night, and OLED Black. Keep all editor text and controls usable across every theme.

Follow the existing compact control language:

- 6–8 px radii
- subtle borders and backgrounds
- Lucide icons
- restrained accent color
- short opacity/transform transitions

Do not redesign unrelated surfaces while fixing a focused interaction.

## Change Checklist

For any editor or persistence change:

1. Type into an existing document and confirm the content survives reload.
2. Confirm a new distinct version appears in Version History.
3. Restore an older version and confirm documents and active document change together.
4. If file backup changed, test connect, automatic rewrite, permission loss, invalid backup, and restore.
5. Confirm save labels match the actual storage result.
6. Confirm clicking earlier text does not jump, while typing still follows Typewriter mode.
7. Run `npm run build`.
8. Rebuild with `npm run dist`, replace `/Applications/Distraction Free Writer.app`, and update the GitHub Release `.dmg` if pushing to `main`.

