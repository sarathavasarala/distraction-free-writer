# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People doing sustained drafting and revision who want the writing surface to stay out of their way.

## Product Purpose

Distraction Free Writer is a local-first Markdown writing app for focused drafting. Success means writers can enter, stay in, and return to a writing session without visual interruption or losing their work.

## Positioning

The interface deliberately recedes during writing. Focus and Typewriter modes shape attention around the current text while the product keeps the workspace local and immediately saved.

## Operating Context

The product runs in a browser and as an installable macOS app. Writers create, import, edit, organize, export, and recover Markdown documents without an account or backend.

## Capabilities and Constraints

- React, Vite, Electron, and CodeMirror power the app.
- Documents save immediately to localStorage, with delayed IndexedDB history and an optional real-file backup.
- Focus mode, Typewriter mode, syntax highlighting, typography settings, themes, and quiet keystroke sounds support the writing experience.
- Stable document IDs, timestamps, save behavior, and recovery behavior must be preserved.

## Brand Commitments

- Product name: Distraction Free Writer.
- The product should feel calm, writerly, and precise rather than like a generic productivity app.
- Interface chrome should stay quiet and disappear during active writing.

## Evidence on Hand

- Current application interface and themes in `src/`.
- Current app icon source and generated assets in `build/`.
- No external brand assets or claims are established.

## Product Principles

- The text is always the focal point.
- Controls should be deliberate, quiet, and useful rather than decorative.
- Saving and recovery must remain truthful and dependable.
- Small details should reward sustained use without demanding attention.
