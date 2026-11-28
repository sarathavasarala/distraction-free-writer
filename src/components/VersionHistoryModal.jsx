import React, { useEffect, useState } from 'react';
import { Clock3, RotateCcw, X } from 'lucide-react';
import { listRevisions } from '../utils/durableStorage';

export default function VersionHistoryModal({ isOpen, onClose, onRestore }) {
  const [revisions, setRevisions] = useState([]);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    listRevisions()
      .then((items) => {
        if (!cancelled) {
          setRevisions(items);
          setLoadError('');
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError('Version history could not be loaded.');
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container history-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Clock3 size={18} className="modal-icon" />
            <h3 className="modal-title">Version History</h3>
          </div>
          <button className="btn-icon-subtle" onClick={onClose} aria-label="Close version history">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body history-list">
          {loadError && <p className="storage-error">{loadError}</p>}
          {!loadError && revisions.length === 0 && (
            <p className="history-empty">Versions appear here after you make an edit.</p>
          )}
          {revisions.map((revision) => {
            const activeDocument = revision.documents.find(
              (document) => document.id === revision.activeDocId
            ) || revision.documents[0];
            const preview = activeDocument?.content?.replace(/\s+/g, ' ').trim();

            return (
              <div className="history-item" key={revision.id}>
                <div className="history-item-copy">
                  <strong>{activeDocument?.title || 'Untitled'}</strong>
                  <span>{new Intl.DateTimeFormat(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(revision.savedAt))}</span>
                  <p>{preview || 'Empty document'}</p>
                </div>
                <button
                  className="btn-secondary"
                  onClick={() => onRestore(revision)}
                >
                  <RotateCcw size={14} />
                  Restore
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
