import React, { useState, useRef, useEffect } from 'react';
import {
  PanelLeft,
  Sun,
  Moon,
  Coffee,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  ScanText,
  Download,
  TextCursor,
  Volume2,
  VolumeX,
  Share2,
  FileCode,
  FileText,
  Printer,
  Pin,
  PencilLine,
} from 'lucide-react';
import { exportFile } from '../utils/storage';

export default function HeaderToolbar({
  document,
  onUpdateTitle,
  sidebarOpen,
  isSidebarDocked,
  onToggleSidebar,
  settings,
  onUpdateSettings,
  onOpenSettings,
  onOpenSyntax,
  isFullscreen,
  onToggleFullscreen,
  isChromeHidden,
  isChromePinned,
  onToggleChromePin,
}) {
  const [exportOpen, setExportOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(document?.title || '');
  const exportRef = useRef(null);

  useEffect(() => {
    setTitleInput(document?.title || '');
  }, [document?.title]);

  // Close export dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (exportRef.current && !exportRef.current.contains(e.target)) {
        setExportOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (titleInput.trim()) {
      onUpdateTitle(titleInput.trim());
    } else {
      setTitleInput(document?.title || 'Untitled');
    }
  };

  const cycleTheme = () => {
    const themes = ['day', 'sepia', 'night', 'pure-black'];
    const currentIdx = themes.indexOf(settings.theme);
    const nextTheme = themes[(currentIdx + 1) % themes.length];
    onUpdateSettings({ ...settings, theme: nextTheme });
  };

  const toggleTypewriter = () => {
    onUpdateSettings({ ...settings, typewriterMode: !settings.typewriterMode });
  };

  const toggleSound = () => {
    const nextSound = settings.soundEffect === 'off' ? 'typewriter' : 'off';
    onUpdateSettings({ ...settings, soundEffect: nextSound });
  };

  const renderThemeIcon = () => {
    if (settings.theme === 'sepia') return <Coffee size={16} />;
    if (settings.theme === 'night' || settings.theme === 'pure-black') return <Moon size={16} />;
    return <Sun size={16} />;
  };

  return (
    <header className={`top-toolbar ${isChromeHidden ? 'toolbar-dimmed' : ''}`}>
      {/* Left side: Sidebar toggle and Document title */}
      <div className="toolbar-section toolbar-left">
        {!isSidebarDocked && (
          <button
            className={`btn-icon ${sidebarOpen ? 'active' : ''}`}
            onClick={onToggleSidebar}
            title="Toggle Documents (⌘\)"
            aria-label="Toggle Documents"
          >
            <PanelLeft size={17} />
          </button>
        )}

        <div className="doc-title-container">
          {isEditingTitle ? (
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleTitleSubmit();
                if (e.key === 'Escape') {
                  setTitleInput(document?.title || '');
                  setIsEditingTitle(false);
                }
              }}
              className="doc-title-input"
              autoFocus
            />
          ) : (
            <button
              type="button"
              className="doc-title-display"
              onClick={() => setIsEditingTitle(true)}
              title="Click to rename document"
            >
              <span>{document?.title || 'Untitled'}</span>
              <PencilLine className="doc-title-edit-icon" size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Center: Focus & Flow Controls */}
      <div className="toolbar-section toolbar-center">
        <div className="writing-mode-cluster">
          <span className="focus-scope-label">Focus</span>
          <div className="segmented-control focus-segmented" title="Focus Mode (⌘F)">
            <button
              className={`segment-btn ${settings.focusMode === 'none' ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, focusMode: 'none' })}
            >
              All
            </button>
            <button
              className={`segment-btn ${settings.focusMode === 'sentence' ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, focusMode: 'sentence' })}
            >
              Sentence
            </button>
            <button
              className={`segment-btn ${settings.focusMode === 'paragraph' ? 'active' : ''}`}
              onClick={() => onUpdateSettings({ ...settings, focusMode: 'paragraph' })}
            >
              Paragraph
            </button>
          </div>
          <span className="writing-mode-divider" aria-hidden="true" />
          <button
            className={`btn-toolbar typewriter-toggle ${settings.typewriterMode ? 'active' : ''}`}
            onClick={toggleTypewriter}
            title="Typewriter Scrolling (Active line centered) (⌘T)"
            aria-pressed={settings.typewriterMode}
          >
            <TextCursor size={15} />
            <span className="btn-label">Typewriter</span>
          </button>
        </div>
      </div>

      {/* Right side: Inspection, ambience, document, and window controls */}
      <div className="toolbar-section toolbar-right">
        <div className="toolbar-utility-group">
          <button
            className={`btn-icon ${settings.syntaxHighlight?.enabled ? 'active' : ''}`}
            onClick={onOpenSyntax}
            title="Syntax & Grammar Inspector (⌘⇧H)"
          >
            <ScanText size={16} />
          </button>

          <button
            className={`btn-icon ${settings.soundEffect !== 'off' ? 'active' : ''}`}
            onClick={toggleSound}
            title={`Keystroke sound: ${settings.soundEffect}`}
            aria-pressed={settings.soundEffect !== 'off'}
          >
            {settings.soundEffect !== 'off' ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button
            className="btn-icon"
            onClick={cycleTheme}
            title={`Theme: ${settings.theme.toUpperCase()} (Click to cycle)`}
          >
            {renderThemeIcon()}
          </button>
        </div>

        <div className="toolbar-utility-group">
          <div className="export-menu-wrapper" ref={exportRef}>
            <button
              className={`btn-icon ${exportOpen ? 'active' : ''}`}
              onClick={() => setExportOpen(!exportOpen)}
              title="Export Document"
              aria-expanded={exportOpen}
            >
              <Download size={16} />
            </button>

            {exportOpen && (
              <div className="dropdown-menu">
                <div className="dropdown-header">Export document</div>
                <button
                  className="dropdown-item"
                  onClick={() => {
                    exportFile(document, 'md');
                    setExportOpen(false);
                  }}
                >
                  <FileCode size={15} />
                  <span>Markdown (.md)</span>
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => {
                    exportFile(document, 'txt');
                    setExportOpen(false);
                  }}
                >
                  <FileText size={15} />
                  <span>Plain Text (.txt)</span>
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => {
                    exportFile(document, 'html');
                    setExportOpen(false);
                  }}
                >
                  <Share2 size={15} />
                  <span>Standalone HTML (.html)</span>
                </button>
                <div className="dropdown-divider" />
                <button
                  className="dropdown-item"
                  onClick={() => {
                    window.print();
                    setExportOpen(false);
                  }}
                >
                  <Printer size={15} />
                  <span>Print or save as PDF</span>
                </button>
              </div>
            )}
          </div>

          <button
            className="btn-icon"
            onClick={onOpenSettings}
            title="Writing preferences"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>

        <div className="toolbar-utility-group toolbar-window-group">
          <button
            className={`btn-icon ${isChromePinned ? 'active' : ''}`}
            onClick={onToggleChromePin}
            title={isChromePinned ? 'Let writing controls recede' : 'Keep writing controls visible'}
            aria-label={isChromePinned ? 'Let writing controls recede' : 'Keep writing controls visible'}
            aria-pressed={isChromePinned}
          >
            <Pin size={15} />
          </button>

          <button
            className="btn-icon"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
