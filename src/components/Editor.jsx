import React, { useRef, useEffect } from 'react';
import { EditorState, Transaction } from '@codemirror/state';
import { EditorView, keymap, placeholder as cmPlaceholder } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { soundManager } from '../utils/audio';
import {
  themeCompartment,
  focusCompartment,
  syntaxCompartment,
  historyCompartment,
  createEditorTheme,
  createFocusPlugin,
  createSyntaxPlugin
} from './cmExtensions';

export default function Editor({
  document,
  onUpdateContent,
  settings,
  onActivity,
}) {
  const containerRef = useRef(null);
  const viewRef = useRef(null);
  const isInternalUpdate = useRef(false);
  const prevDocIdRef = useRef(document?.id);
  const settingsRef = useRef(settings);
  const onActivityRef = useRef(onActivity);
  const onUpdateContentRef = useRef(onUpdateContent);

  settingsRef.current = settings;
  onActivityRef.current = onActivity;
  onUpdateContentRef.current = onUpdateContent;

  // Initialize CodeMirror editor
  useEffect(() => {
    if (!containerRef.current) return;

    // Keystroke sound listener plugin
    const soundKeyPlugin = EditorView.domEventHandlers({
      keydown(event) {
        onActivityRef.current();
        if (settingsRef.current.soundEffect !== 'off' && !event.isComposing) {
          if (event.key === 'Enter') {
            soundManager.playKey('enter');
          } else if (event.key === ' ') {
            soundManager.playKey('space');
          } else if (event.key === 'Backspace' || event.key === 'Delete') {
            soundManager.playKey('backspace');
          } else if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key.length === 1) {
            soundManager.playKey('regular');
          }
        }
      },
      mousedown() {
        onActivityRef.current();
      }
    });

    // Content change listener
    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        if (!isInternalUpdate.current) {
          const newDoc = update.state.doc.toString();
          onUpdateContentRef.current(newDoc);
        }
      }

      const isPointerSelection = update.transactions.some((transaction) =>
        transaction.isUserEvent('select.pointer')
      );

      // Keep typed text and keyboard navigation centered without moving a clicked passage.
      if (
        !isInternalUpdate.current &&
        settingsRef.current.typewriterMode &&
        (update.docChanged || (update.selectionSet && !isPointerSelection))
      ) {
        const head = update.state.selection.main.head;
        update.view.dispatch({
          effects: EditorView.scrollIntoView(head, { y: 'center' })
        });
      }
    });

    const startState = EditorState.create({
      doc: document?.content || '',
      extensions: [
        historyCompartment.of(history()),
        markdown(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        cmPlaceholder('Start typing...'),
        EditorView.lineWrapping,
        soundKeyPlugin,
        updateListener,
        themeCompartment.of(createEditorTheme(settings.fontSize, settings.fontFamily)),
        focusCompartment.of(createFocusPlugin(settings.focusMode)),
        syntaxCompartment.of(createSyntaxPlugin(settings.syntaxHighlight)),
      ]
    });

    const view = new EditorView({
      state: startState,
      parent: containerRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []); // Run once on mount

  useEffect(() => {
    soundManager.setSoundType(settings.soundEffect);
  }, [settings.soundEffect]);

  // Sync external document content changes (switching docs, restoring versions/backups)
  useEffect(() => {
    if (!viewRef.current) return;

    const docIdChanged = prevDocIdRef.current !== document?.id;
    prevDocIdRef.current = document?.id;

    const currentDoc = viewRef.current.state.doc.toString();
    const targetDoc = document?.content || '';

    if (!docIdChanged && currentDoc === targetDoc) return;

    isInternalUpdate.current = true;
    try {
      if (currentDoc !== targetDoc) {
        viewRef.current.dispatch({
          changes: { from: 0, to: currentDoc.length, insert: targetDoc },
          ...(docIdChanged ? { selection: { anchor: 0 } } : {}),
          annotations: Transaction.addToHistory.of(false),
        });
      } else if (docIdChanged) {
        viewRef.current.dispatch({
          selection: { anchor: 0 },
          annotations: Transaction.addToHistory.of(false),
        });
      }

      // Reset undo/redo history so each document or restored state starts clean
      viewRef.current.dispatch({
        effects: historyCompartment.reconfigure([]),
      });
      viewRef.current.dispatch({
        effects: historyCompartment.reconfigure(history()),
      });

      if (docIdChanged) {
        viewRef.current.scrollDOM.scrollTop = 0;
      }
    } finally {
      isInternalUpdate.current = false;
    }
  }, [document?.id, document?.content]);

  // Dynamically update theme and font size in CodeMirror
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: themeCompartment.reconfigure(
        createEditorTheme(settings.fontSize, settings.fontFamily)
      )
    });
  }, [settings.fontSize, settings.fontFamily, settings.theme]);

  // Dynamically update Focus mode (Sentence / Paragraph)
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: focusCompartment.reconfigure(createFocusPlugin(settings.focusMode))
    });
  }, [settings.focusMode]);

  // Dynamically update Syntax highlighting
  useEffect(() => {
    if (!viewRef.current) return;
    viewRef.current.dispatch({
      effects: syntaxCompartment.reconfigure(createSyntaxPlugin(settings.syntaxHighlight))
    });
  }, [settings.syntaxHighlight]);

  const fontClass = `font-${settings.fontFamily}`;
  const widthClass = `width-${settings.lineWidth}`;

  return (
    <div className={`editor-viewport ${fontClass} ${widthClass}`}>
      <div className="editor-paper" ref={containerRef} />
    </div>
  );
}
