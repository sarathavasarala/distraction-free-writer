# Distraction Free Writer

A simple, local-first Markdown writing app for macOS and the browser. No accounts, no cloud sync — everything stays on your machine.

**Download (macOS Apple Silicon):** [Latest Release (`.dmg`)](https://github.com/sarathavasarala/distraction-free-writer/releases/latest)

## What it does

- **Quiet writing surface:** The top and bottom bars hide automatically when you start typing (`Esc` or the top edge brings them back, or you can pin them). Includes Focus mode (sentence/paragraph dimming), Typewriter mode (centered active line), and optional keystroke sounds.
- **Pinnable documents sidebar:** Switch, search, or import `.md`/`.txt` drafts from the sidebar (`⌘\` / `Ctrl+\`). Pin it next to the editor when working across multiple files, or hide it anytime.
- **Saved on your device with backups:** Your writing saves automatically as you type, keeps recent snapshots in Version History in case you need to go back, and can mirror to a backup file on your computer. Export anytime to Markdown, plain text, HTML, or PDF.
- **Themes, fonts & grammar check:** Four themes (Day, Sepia, Night, OLED Black), five fonts (iA Writer Quattro/Duo/Mono, Newsreader, Inter), and an optional part-of-speech / weak-phrase highlighter (`⌘⇧H`).

## Install on macOS

1. Download `Distraction Free Writer-1.0.0-arm64.dmg` from [Releases](https://github.com/sarathavasarala/distraction-free-writer/releases/latest).
2. Open the `.dmg` and drag **Distraction Free Writer** into **Applications**.
3. Since the app isn't code-signed, right-click it in **Applications** → **Open** the first time you launch it.

## Run from source

```bash
git clone https://github.com/sarathavasarala/distraction-free-writer.git
cd distraction-free-writer
npm install

npm run dev    # Web app
npm run app    # Electron desktop app (run alongside dev)
npm run build  # Production web build
npm run dist   # Build macOS .dmg / .zip into release/
```

## Shortcuts

- `⌘\` / `Ctrl+\` — Toggle sidebar
- `⌘F` / `Ctrl+F` — Cycle Focus mode
- `⌘T` / `Ctrl+T` — Toggle Typewriter mode
- `⌘⇧H` / `Ctrl+Shift+H` — Syntax & Grammar Inspector
- `⌘⇧N` / `Ctrl+Shift+N` — New document
- `Esc` — Reveal bars / close dialogs

---

Built with React, Vite, Electron, CodeMirror 6, `compromise`, and Lucide. Keystroke audio samples by `eklee` and `qubodup` (CC BY 3.0).
