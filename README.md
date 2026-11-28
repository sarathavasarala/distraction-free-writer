# Distraction Free Writer

> A quiet, local-first Markdown writing space where the interface steps out of the way as soon as you start typing.

Distraction Free Writer is a desktop and browser writing app built for drafting without visual noise. There is no account, no cloud sync, and no feed or formatting clutter competing for your attention — just a clean page, your words, and local saving you can inspect and back up yourself.

**Download for macOS (Apple Silicon):** [Latest Release (`.dmg`)](https://github.com/sarathavasarala/distraction-free-writer/releases/latest)

---

## Why it exists

Most writing tools ask you to manage toolbars, sidebars, accounts, and popups before you've written a paragraph. Distraction Free Writer tries to stay out of the way:

- **The chrome recedes as you write.** As soon as you start typing, the top toolbar and bottom word-count bar fade out. Pausing doesn't bring them back — press `Esc` or click the subtle top reveal strip when you want them, or pin them visible.
- **Stay inside the current thought.** **Focus mode** dims everything except the active sentence or paragraph. **Typewriter mode** keeps the line you're typing centered without jumping the page when you click back to read an earlier passage.
- **Keep your drafts nearby when you want them.** Open the documents sidebar (`⌘\` / `Ctrl+\`) as a quick drawer, or pin it next to the editor when you're working across multiple pieces. Hide it again whenever you want just the page.
- **Tactile without being noisy.** Optional quiet keystroke sounds (Soft Tactile or Quiet Mechanical) give subtle feedback while drafting, and can be muted in one click.

---

## How your writing is saved

Your documents never leave your machine. Saving happens in three local layers:

1. **Immediate save:** Every keystroke writes directly to `localStorage` so nothing is lost if a tab or window closes.
2. **Version history:** After a short pause, snapshots are saved to IndexedDB (keeping up to 100 recent versions you can browse and restore from).
3. **Optional disk backup:** You can link a local `.json` backup file in Settings so changes are also written straight to disk outside app storage, or export any draft as Markdown (`.md`), Plain Text (`.txt`), standalone HTML (`.html`), or PDF via Print.

The macOS desktop app keeps its own isolated profile in `~/Library/Application Support/Distraction Free Writer`, separate from your browser.

---

## Features at a glance

- **Typography & themes:** Choose between **iA Writer Quattro**, **iA Writer Duo**, **iA Writer Mono**, **Newsreader**, and **Inter**, with adjustable font size, line width, and four themes (**Day**, **Sepia**, **Night**, **OLED Black**).
- **Syntax & style check:** Optional part-of-speech highlighting (nouns, verbs, adjectives, adverbs, conjunctions) and weak-phrase detection (`⌘⇧H` / `Ctrl+Shift+H`).
- **Document management:** Search across drafts, rename inline, import `.md` / `.markdown` / `.txt` files from disk, and pin or hide the sidebar.

---

## Install on macOS

1. Download `Distraction Free Writer-1.0.0-arm64.dmg` from [Releases](https://github.com/sarathavasarala/distraction-free-writer/releases/latest).
2. Open the `.dmg` and drag **Distraction Free Writer** into **Applications**.
3. The app is currently unsigned, so on first launch macOS may prompt you — right-click the app in **Applications** and choose **Open** (or allow it in **System Settings → Privacy & Security**).

---

## Running from source

### Prerequisites

- Node.js 18+

### Commands

```bash
git clone https://github.com/sarathavasarala/distraction-free-writer.git
cd distraction-free-writer
npm install

# Run in the browser
npm run dev

# Run the Electron desktop app against the dev server (in a second terminal)
npm run app

# Build the production web bundle
npm run build

# Package the macOS .dmg and .zip into release/
npm run dist
```

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘\` / `Ctrl+\` | Show or hide the documents sidebar |
| `⌘F` / `Ctrl+F` | Cycle Focus mode (`All` → `Sentence` → `Paragraph`) |
| `⌘T` / `Ctrl+T` | Toggle Typewriter mode |
| `⌘⇧H` / `Ctrl+Shift+H` | Open Syntax & Grammar Inspector |
| `⌘⇧N` / `Ctrl+Shift+N` | Create a new document |
| `Esc` | Close dialogs / reveal writing controls |

---

## Tech Stack & Credits

- **UI & Editor:** React 19, Vite, CodeMirror 6, Lucide React
- **Desktop shell:** Electron & `electron-builder`
- **Grammar analysis:** `compromise`
- **Keystroke sound samples:** Recorded by `eklee` and `qubodup` (CC BY 3.0)
