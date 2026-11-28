import { EditorView, Decoration, ViewPlugin } from '@codemirror/view';
import { RangeSetBuilder, Compartment } from '@codemirror/state';
import { analyzeSyntax } from '../utils/nlp';

// Compartments for dynamic reconfiguration without full editor remount
export const themeCompartment = new Compartment();
export const focusCompartment = new Compartment();
export const syntaxCompartment = new Compartment();
export const typewriterCompartment = new Compartment();
export const historyCompartment = new Compartment();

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
        const cursor = view.state.selection.main.head;
        const docLength = doc.length;

        if (docLength === 0) return builder.finish();

        let activeStart = 0;
        let activeEnd = docLength;

        if (focusMode === 'sentence') {
          // Find sentence boundaries around cursor
          const text = doc.toString();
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
          // A paragraph is a contiguous block of non-empty lines separated by blank lines (\n\s*\n).
          const isBlankLine = (lineObj) => lineObj.text.trim().length === 0;
          const currentLine = doc.lineAt(cursor);

          if (isBlankLine(currentLine)) {
            activeStart = currentLine.from;
            activeEnd = currentLine.to;
          } else {
            let startLineNum = currentLine.number;
            let endLineNum = currentLine.number;

            while (startLineNum > 1 && !isBlankLine(doc.line(startLineNum - 1))) {
              startLineNum--;
            }
            while (endLineNum < doc.lines && !isBlankLine(doc.line(endLineNum + 1))) {
              endLineNum++;
            }

            activeStart = doc.line(startLineNum).from;
            activeEnd = doc.line(endLineNum).to;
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

const POS_MARKS = {
  noun: Decoration.mark({ class: 'pos-tag pos-noun' }),
  verb: Decoration.mark({ class: 'pos-tag pos-verb' }),
  adj: Decoration.mark({ class: 'pos-tag pos-adj' }),
  adv: Decoration.mark({ class: 'pos-tag pos-adv' }),
  conj: Decoration.mark({ class: 'pos-tag pos-conj' }),
  cliche: Decoration.mark({ class: 'pos-tag pos-cliche' }),
};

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

        if (doc.length === 0 || view.visibleRanges.length === 0) {
          return builder.finish();
        }

        // Expand visibleRanges to full line boundaries and merge overlapping ranges
        const expandedRanges = view.visibleRanges
          .map(({ from, to }) => {
            const clampedFrom = Math.max(0, Math.min(from, doc.length));
            const clampedTo = Math.max(clampedFrom, Math.min(to, doc.length));
            return {
              from: doc.lineAt(clampedFrom).from,
              to: doc.lineAt(clampedTo).to,
            };
          })
          .sort((a, b) => a.from - b.from);

        const mergedRanges = [];
        for (const range of expandedRanges) {
          const prev = mergedRanges[mergedRanges.length - 1];
          if (prev && range.from <= prev.to) {
            prev.to = Math.max(prev.to, range.to);
          } else {
            mergedRanges.push({ from: range.from, to: range.to });
          }
        }

        let lastAddedTo = 0;

        for (const range of mergedRanges) {
          const sliceText = doc.sliceString(range.from, range.to);
          if (!sliceText.trim()) continue;

          const tokens = analyzeSyntax(sliceText, syntaxSettings);
          for (const token of tokens) {
            if (!token.posType) continue;
            const mark = POS_MARKS[token.posType];
            if (!mark) continue;

            if (typeof token.from !== 'number' || typeof token.to !== 'number' || token.from >= token.to) {
              continue;
            }

            const absFrom = range.from + token.from;
            const absTo = range.from + token.to;
            if (absFrom < lastAddedTo || absTo > range.to) continue;

            builder.add(absFrom, absTo, mark);
            lastAddedTo = absTo;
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
