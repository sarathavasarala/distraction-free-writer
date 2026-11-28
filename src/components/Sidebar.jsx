import React, { useState } from 'react';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Search, 
  Upload, 
  Download, 
  X,
  FilePlus2,
  FolderOpen,
  Pin
} from 'lucide-react';
import { exportFile } from '../utils/storage';

export default function Sidebar({
  isOpen,
  isPinned,
  onTogglePin,
  onClose,
  documents,
  activeDocId,
  onSelectDoc,
  onCreateDoc,
  onDeleteDoc,
  onImportDoc,
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDocs = documents.filter(doc => {
    const q = searchQuery.toLowerCase();
    return (
      (doc.title || '').toLowerCase().includes(q) ||
      (doc.content || '').toLowerCase().includes(q)
    );
  });

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      const title = file.name.replace(/\.[^/.]+$/, '');
      onImportDoc({ title, content });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleOpenLocalFile = async () => {
    if (window.showOpenFilePicker) {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [
            {
              description: 'Markdown & Text Documents',
              accept: { 'text/markdown': ['.md', '.markdown'], 'text/plain': ['.txt'] }
            }
          ]
        });
        const file = await handle.getFile();
        const content = await file.text();
        const title = file.name.replace(/\.[^/.]+$/, '');
        onImportDoc({ title, content });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('File pick error:', err);
        }
      }
    } else {
      document.getElementById('file-upload-input')?.click();
    }
  };

  return (
    <>
      {/* Backdrop for unpinned overlay drawer */}
      {isOpen && !isPinned && <div className="sidebar-scrim" onClick={onClose} />}

      <aside
        className={`sidebar-container ${isOpen ? 'open' : 'closed'} ${isPinned ? 'pinned' : ''}`}
        aria-hidden={!isOpen}
      >
        <div className="sidebar-header">
          <div className="sidebar-title-area">
            <span className="sidebar-brand">WRITER</span>
            <span className="sidebar-count">{documents.length}</span>
          </div>
          <div className="sidebar-actions">
            <button 
              className="btn-icon" 
              onClick={onCreateDoc} 
              title="New Document (⌘⇧N)"
              aria-label="New Document"
            >
              <Plus size={18} />
            </button>
            <button
              className={`btn-icon ${isPinned ? 'active' : ''}`}
              onClick={onTogglePin}
              title={isPinned ? 'Unpin sidebar (overlay mode)' : 'Pin sidebar (keep fixed)'}
              aria-label={isPinned ? 'Unpin sidebar' : 'Pin sidebar'}
              aria-pressed={isPinned}
            >
              <Pin size={15} />
            </button>
            <button 
              className="btn-icon" 
              onClick={onClose} 
              title="Hide Sidebar (⌘\)"
              aria-label="Hide Sidebar"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Search input */}
        <div className="sidebar-search">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button className="search-clear" onClick={() => setSearchQuery('')}>
              ×
            </button>
          )}
        </div>

        {/* Documents list */}
        <div className="sidebar-list">
          {filteredDocs.length === 0 ? (
            <div className="sidebar-empty">
              <span>No documents found</span>
            </div>
          ) : (
            filteredDocs.map((doc) => {
              const isActive = doc.id === activeDocId;
              const preview = (doc.content || '')
                .replace(/^[#>-]+\s*/gm, '')
                .slice(0, 70)
                .trim() || 'Empty document';
              
              const dateStr = new Date(doc.updatedAt || doc.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric'
              });

              return (
                <div
                  key={doc.id}
                  className={`doc-item ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectDoc(doc.id)}
                >
                  <div className="doc-item-main">
                    <div className="doc-item-title-row">
                      <span className="doc-item-title">
                        {doc.title || 'Untitled'}
                      </span>
                      <span className="doc-item-date">{dateStr}</span>
                    </div>
                    <p className="doc-item-preview">{preview}</p>
                  </div>

                  <div className="doc-item-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="btn-icon-subtle danger"
                      onClick={() => onDeleteDoc(doc.id)}
                      title="Delete document"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer actions: Import / Open from computer */}
        <div className="sidebar-footer">
          <button className="sidebar-footer-btn" onClick={handleOpenLocalFile} title="Open file from your computer">
            <FolderOpen size={15} />
            <span>Open from Disk</span>
          </button>
          <input
            id="file-upload-input"
            type="file"
            accept=".md,.markdown,.txt"
            style={{ display: 'none' }}
            onChange={handleFileUpload}
          />
        </div>
      </aside>
    </>
  );
}
