import { EditorView, Decoration, ViewPlugin } from '@codemirror/view';
import { RangeSetBuilder, Compartment } from '@codemirror/state';
import { analyzeSyntax } from '../utils/nlp';

// Compartments for dynamic reconfiguration without full editor remount
export const themeCompartment = new Compartment();
export const focusCompartment = new Compartment();
export const syntaxCompartment = new Compartment();
export const typewriterCompartment = new Compartment();

/**
 * Custom Editor Theme matching Day, Sepia, Night, and Pure Black
 */
export function createEditorTheme(fontSize, fontFamily) {
  return EditorView.theme({
    '&': {
      height: '100%',
      fontSize: `${fontSize}px`,
      outline: 'none !important',
      backgroundColor: 'transparent',
    },
    '.cm-scroller': {
      fontFamily: 'inherit',
      lineHeight: 'var(--line-height)',
      padding: '40vh 0', // Allows first and last lines to be centered
      overflowY: 'auto',
    },
    '.cm-content': {
      caretColor: 'var(--caret-color)',
      color: 'var(--text-primary)',
      padding: '0',
      maxWidth: '100%',
      letterSpacing: '0.01em',
    },
    '.cm-line': {
      padding: '0',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeft: '2.5px solid var(--caret-color) !important',
      marginLeft: '-1px',
    },
    '&.cm-focused .cm-cursor': {
      borderLeft: '2.5px solid var(--caret-color) !important',
    },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
      backgroundColor: 'var(--selection-bg) !important',
    },
    '.cm-focus-dimmed': {
      opacity: '0.22',
      transition: 'opacity 0.15s ease',
    },
    '.cm-focus-active': {
      opacity: '1',
      transition: 'opacity 0.15s ease',
    }
  });
}

/**
 * Focus Mode Decoration Plugin (Sentence & Paragraph Dimming)
 */
export function createFocusPlugin(focusMode) {
  if (!focusMode || focusMode === 'none') {
    return [];
  }

  return ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = this.buildDecorations(view);
      }

      update(update) {
        if (update.docChanged || update.selectionSet || update.viewportChanged) {
          this.decorations = this.buildDecorations(update.view);
        }
      }

      buildDecorations(view) {
        const builder = new RangeSetBuilder();
        const doc = view.state.doc;
        const text = doc.toString();
        const cursor = view.state.selection.main.head;
        const docLength = doc.length;

        if (docLength === 0) return builder.finish();

        let activeStart = 0;
        let activeEnd = docLength;

        if (focusMode === 'sentence') {
          // Find sentence boundaries around cursor
          const sentenceRegex = /[^.!?\n]+[.!?]+(\s+|$)|[^\n]+(\n+|$)/g;
          let match;
          while ((match = sentenceRegex.exec(text)) !== null) {
            const start = match.index;
            const end = start + match[0].length;
            if (cursor >= start && cursor <= end) {
              activeStart = start;
              activeEnd = end;
              break;
            }
          }
        } else if (focusMode === 'paragraph') {
          // Find paragraph boundaries (\n\n) around cursor
          const paraRegex = /[^\n]+(\n\n+|$)/g;
          let match;
          while ((match = paraRegex.exec(text)) !== null) {
            const start = match.index;
            const end = start + match[0].length;
            if (cursor >= start && cursor <= end) {
              activeStart = start;
              activeEnd = end;
              break;
            }
          }
        }

        const dimmedMark = Decoration.mark({ class: 'cm-focus-dimmed' });

        // Dim before active
        if (activeStart > 0) {
          builder.add(0, activeStart, dimmedMark);
        }

        // Dim after active
        if (activeEnd < docLength) {
          builder.add(activeEnd, docLength, dimmedMark);
        }

        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}

/**
 * Syntax Highlight Plugin (POS Tagging)
 */
export function createSyntaxPlugin(syntaxSettings) {
  if (!syntaxSettings || !syntaxSettings.enabled) {
    return [];
  }

  return ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = this.buildDecorations(view);
      }

      update(update) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.buildDecorations(update.view);
        }
      }

      buildDecorations(view) {
        const builder = new RangeSetBuilder();
        const doc = view.state.doc;
        const text = doc.toString();

        if (!text.trim()) return builder.finish();

        // Run syntax analyzer
        const tokens = analyzeSyntax(text, syntaxSettings);
        let searchIndex = 0;

        for (const token of tokens) {
          if (!token.posType) continue;

          const word = token.text;
          const pos = text.indexOf(word, searchIndex);
          if (pos !== -1) {
            const from = pos;
            const to = pos + word.length;
            searchIndex = to;

            const mark = Decoration.mark({ class: `pos-tag pos-${token.posType}` });
            builder.add(from, to, mark);
          }
        }

        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}
