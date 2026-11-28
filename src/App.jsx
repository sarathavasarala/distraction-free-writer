import React, { useState, useEffect, useCallback, useRef } from 'react';
import HeaderToolbar from './components/HeaderToolbar';
import FooterStats from './components/FooterStats';
import Editor from './components/Editor';
import Sidebar from './components/Sidebar';
import SettingsModal from './components/SettingsModal';
import SyntaxModal from './components/SyntaxModal';
import VersionHistoryModal from './components/VersionHistoryModal';
import {
  connectBackupFile,
  getBackupStatus,
  openBackupFile,
  saveDurableWorkspace,
} from './utils/durableStorage';
import {
  loadDocuments,
  saveDocuments,
  loadActiveDocId,
  saveActiveDocId,
  loadSettings,
  saveSettings,
  DEFAULT_SETTINGS
} from './utils/storage';

let lastDocTimestamp = 0;

function createDocId() {
  const now = Date.now();
  lastDocTimestamp = now > lastDocTimestamp ? now : lastDocTimestamp + 1;
  return `doc-${lastDocTimestamp}`;
}

export default function App() {
  const [documents, setDocuments] = useState(loadDocuments);
  const [activeDocId, setActiveDocId] = useState(loadActiveDocId);
  const [settings, setSettings] = useState(loadSettings);

  const [sidebarOpen, setSidebarOpen] = useState(() =>
    Boolean(settings.sidebarPinned && settings.sidebarOpen)
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syntaxOpen, setSyntaxOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(window.document.fullscreenElement));
  const [isChromeVisible, setIsChromeVisible] = useState(true);
  const [saveStatus, setSaveStatus] = useState('Saved in browser');
  const [backupStatus, setBackupStatus] = useState('checking');

  // Active document object
  const activeDoc = documents.find((d) => d.id === activeDocId) || documents[0] || {
    id: 'doc-default',
    title: 'Untitled',
    content: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const activeDocRef = useRef(activeDoc);
  activeDocRef.current = activeDoc;

  // Sync theme attribute to <html> element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Persist settings
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const setSidebarVisible = useCallback((next) => {
    setSidebarOpen(next);
    setSettings((current) =>
      current.sidebarOpen === next ? current : { ...current, sidebarOpen: next }
    );
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setSidebarVisible(!sidebarOpen);
  }, [sidebarOpen, setSidebarVisible]);

  const handleToggleSidebarPin = useCallback(() => {
    setSettings((current) => {
      const nextPinned = !current.sidebarPinned;
      return {
        ...current,
        sidebarPinned: nextPinned,
        sidebarOpen: nextPinned ? true : current.sidebarOpen,
      };
    });
    setSidebarOpen(true);
  }, []);

  // Keep activeDocId pointed at an existing document
  useEffect(() => {
    if (documents.length > 0 && !documents.some((doc) => doc.id === activeDocId)) {
      setActiveDocId(documents[0].id);
    }
  }, [documents, activeDocId]);

  // Persist active document ID
  useEffect(() => {
    saveActiveDocId(activeDocId);
  }, [activeDocId]);

  useEffect(() => {
    getBackupStatus()
      .then(setBackupStatus)
      .catch(() => setBackupStatus('error'));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setSaveStatus('Saving...');

    const timeout = setTimeout(() => {
      saveDurableWorkspace(documents, activeDocId)
        .then(({ backupStatus: nextBackupStatus }) => {
          if (cancelled) return;
          setBackupStatus(nextBackupStatus);
          setSaveStatus(
            nextBackupStatus === 'connected' ? 'Saved + backed up' : 'Saved in browser'
          );
        })
        .catch(() => {
          if (!cancelled) {
            setBackupStatus('error');
            setSaveStatus('Browser save only');
          }
        });
    }, 800);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [documents, activeDocId]);

  // Writing hides the interface until the user deliberately brings it back.
  const handleActivity = useCallback(() => {
    if (!settings.pinChrome) {
      setIsChromeVisible(false);
    }
  }, [settings.pinChrome]);

  const updateActiveDoc = useCallback((patch) => {
    setDocuments((prev) => {
      const targetId = activeDocRef.current.id;
      const resolvedId = (prev.find((d) => d.id === targetId) || prev[0])?.id ?? targetId;
      const updated = prev.map((doc) => {
        if (doc.id === resolvedId) {
          return {
            ...doc,
            ...patch,
            updatedAt: new Date().toISOString(),
          };
        }
        return doc;
      });
      saveDocuments(updated);
      return updated;
    });
  }, []);

  // Update content of active document
  const handleUpdateContent = useCallback(
    (newContent) => updateActiveDoc({ content: newContent }),
    [updateActiveDoc]
  );

  const handleConnectBackup = async ({ forceNewPicker = false } = {}) => {
    try {
      const nextStatus = await connectBackupFile(documents, activeDocId, { forceNewPicker });
      setBackupStatus(nextStatus);
      if (nextStatus === 'connected') setSaveStatus('Saved + backed up');
    } catch (error) {
      if (error?.name !== 'AbortError') setBackupStatus('error');
    }
  };

  const handleRestoreRevision = (revision) => {
    setDocuments(revision.documents);
    saveDocuments(revision.documents);
    setActiveDocId(revision.activeDocId || revision.documents[0]?.id);
    setHistoryOpen(false);
  };

  const handleRestoreBackup = async () => {
    try {
      const backup = await openBackupFile();
      setDocuments(backup.documents);
      saveDocuments(backup.documents);
      setActiveDocId(backup.activeDocId || backup.documents[0].id);
      setBackupStatus('connected');
      setSettingsOpen(false);
    } catch (error) {
      if (error?.name !== 'AbortError') {
        setBackupStatus('error');
        console.error('Failed to restore Writer backup:', error);
      }
    }
  };

  // Update document title
  const handleUpdateTitle = useCallback(
    (newTitle) => updateActiveDoc({ title: newTitle }),
    [updateActiveDoc]
  );

  const prependNewDoc = useCallback((title, content) => {
    const now = new Date().toISOString();
    const newDoc = {
      id: createDocId(),
      title,
      content,
      createdAt: now,
      updatedAt: now,
    };
    setDocuments((prev) => {
      const updated = [newDoc, ...prev];
      saveDocuments(updated);
      return updated;
    });
    setActiveDocId(newDoc.id);
  }, []);

  // Create new document
  const handleCreateDoc = useCallback(() => {
    prependNewDoc('Untitled Document', '');
  }, [prependNewDoc]);

  // Delete document
  const handleDeleteDoc = useCallback((id) => {
    const now = new Date().toISOString();
    const freshDoc = {
      id: createDocId(),
      title: 'Untitled',
      content: '',
      createdAt: now,
      updatedAt: now,
    };

    setDocuments((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      const updated = remaining.length > 0 ? remaining : [freshDoc];
      saveDocuments(updated);
      return updated;
    });
  }, []);

  // Import document
  const handleImportDoc = useCallback(({ title, content }) => {
    prependNewDoc(title || 'Imported Document', content || '');
    if (!settings.sidebarPinned) {
      setSidebarVisible(false);
    }
  }, [prependNewDoc, settings.sidebarPinned, setSidebarVisible]);

  // Sync fullscreen state with native browser/OS fullscreen events
  useEffect(() => {
    const syncFullscreen = () => {
      const next = Boolean(window.document.fullscreenElement);
      setIsFullscreen(next);
      window.document.documentElement.classList.toggle('fullscreen', next);
    };

    syncFullscreen();
    window.document.addEventListener('fullscreenchange', syncFullscreen);
    return () => window.document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  // Fullscreen toggle
  const handleToggleFullscreen = useCallback(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(window.document.fullscreenElement));
    };

    if (!window.document.fullscreenElement) {
      window.document.documentElement.requestFullscreen().then(syncFullscreen).catch(syncFullscreen);
    } else {
      window.document.exitFullscreen().then(syncFullscreen).catch(syncFullscreen);
    }
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;

      // ⌘/Ctrl + \ : Toggle Sidebar
      if (isCmdOrCtrl && e.key === '\\') {
        e.preventDefault();
        handleToggleSidebar();
      }

      // ⌘/Ctrl + F : Toggle Focus mode
      if (isCmdOrCtrl && e.key.toLowerCase() === 'f' && !e.shiftKey) {
        e.preventDefault();
        const modes = ['none', 'sentence', 'paragraph'];
        const next = modes[(modes.indexOf(settings.focusMode) + 1) % modes.length];
        setSettings((s) => ({ ...s, focusMode: next }));
      }

      // ⌘/Ctrl + T : Toggle Typewriter mode
      if (isCmdOrCtrl && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setSettings((s) => ({ ...s, typewriterMode: !s.typewriterMode }));
      }

      // ⌘/Ctrl + Shift + H : Syntax highlight modal
      if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setSyntaxOpen((prev) => !prev);
      }

      // ⌘/Ctrl + Shift + N : New doc
      if (isCmdOrCtrl && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreateDoc();
      }

      // Esc : Close overlays or restore the writing controls
      if (e.key === 'Escape') {
        if (settingsOpen) setSettingsOpen(false);
        if (syntaxOpen) setSyntaxOpen(false);
        if (historyOpen) setHistoryOpen(false);
        if (sidebarOpen && !settings.sidebarPinned) setSidebarVisible(false);
        setIsChromeVisible(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    settings.focusMode,
    settings.sidebarPinned,
    settingsOpen,
    syntaxOpen,
    historyOpen,
    sidebarOpen,
    setSidebarVisible,
    handleToggleSidebar,
    handleCreateDoc,
  ]);

  const isChromeHidden = !settings.pinChrome && !isChromeVisible;
  const isSidebarDocked = Boolean(settings.sidebarPinned && sidebarOpen);

  return (
    <div className={`app-container ${isSidebarDocked ? 'sidebar-docked' : ''}`}>
      {/* Collapsible Documents Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        isPinned={Boolean(settings.sidebarPinned)}
        onTogglePin={handleToggleSidebarPin}
        onClose={() => setSidebarVisible(false)}
        documents={documents}
        activeDocId={activeDoc.id}
        onSelectDoc={(id) => {
          setActiveDocId(id);
          if (!settings.sidebarPinned) {
            setSidebarVisible(false);
          }
        }}
        onCreateDoc={handleCreateDoc}
        onDeleteDoc={handleDeleteDoc}
        onImportDoc={handleImportDoc}
      />

      {/* Main Distraction-Free Space */}
      <main className="main-writing-area">
        {isChromeHidden && (
          <button
            className="chrome-reveal-zone"
            onClick={() => setIsChromeVisible(true)}
            aria-label="Show writing controls"
            title="Show writing controls"
          />
        )}

        <HeaderToolbar
          document={activeDoc}
          onUpdateTitle={handleUpdateTitle}
          sidebarOpen={sidebarOpen}
          isSidebarDocked={isSidebarDocked}
          onToggleSidebar={handleToggleSidebar}
          settings={settings}
          onUpdateSettings={setSettings}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenSyntax={() => setSyntaxOpen(true)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          isChromeHidden={isChromeHidden}
          isChromePinned={settings.pinChrome}
          onToggleChromePin={() => {
            setSettings((current) => ({ ...current, pinChrome: !current.pinChrome }));
            setIsChromeVisible(true);
          }}
        />

        <Editor
          document={activeDoc}
          onUpdateContent={handleUpdateContent}
          settings={settings}
          onActivity={handleActivity}
        />

        <FooterStats
          content={activeDoc.content || ''}
          isChromeHidden={isChromeHidden}
          saveStatus={saveStatus}
        />
      </main>

      {/* Modals */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        backupStatus={backupStatus}
        onConnectBackup={handleConnectBackup}
        onRestoreBackup={handleRestoreBackup}
        onOpenHistory={() => {
          setSettingsOpen(false);
          setHistoryOpen(true);
        }}
      />

      <SyntaxModal
        isOpen={syntaxOpen}
        onClose={() => setSyntaxOpen(false)}
        content={activeDoc.content || ''}
        settings={settings}
        onUpdateSettings={setSettings}
      />

      <VersionHistoryModal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onRestore={handleRestoreRevision}
      />
    </div>
  );
}
