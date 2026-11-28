import React from 'react';
import {
  X,
  Type,
  Sliders,
  Volume2,
  Palette,
  Command,
  HardDrive,
  History,
  FolderOpen,
} from 'lucide-react';

export default function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  backupStatus,
  onConnectBackup,
  onRestoreBackup,
  onOpenHistory,
}) {
  if (!isOpen) return null;

  const update = (key, val) => {
    onUpdateSettings({ ...settings, [key]: val });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Sliders size={18} className="modal-icon" />
            <h3 className="modal-title">Settings & Typography</h3>
          </div>
          <button className="btn-icon-subtle" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Section: Typography */}
          <div className="settings-section">
            <div className="settings-section-title">
              <Type size={15} />
              <span>Typography</span>
            </div>
            
            <div className="settings-options-grid font-picker">
              <button
                className={`font-choice-btn font-preview-quattro ${settings.fontFamily === 'ia-quattro' ? 'active' : ''}`}
                onClick={() => update('fontFamily', 'ia-quattro')}
              >
                <span className="font-choice-name">iA Quattro</span>
                <span className="font-choice-sub">Proportional</span>
              </button>

              <button
                className={`font-choice-btn font-preview-duo ${settings.fontFamily === 'ia-duo' ? 'active' : ''}`}
                onClick={() => update('fontFamily', 'ia-duo')}
              >
                <span className="font-choice-name">iA Duo</span>
                <span className="font-choice-sub">Duospaced</span>
              </button>

              <button
                className={`font-choice-btn font-preview-mono ${settings.fontFamily === 'ia-mono' ? 'active' : ''}`}
                onClick={() => update('fontFamily', 'ia-mono')}
              >
                <span className="font-choice-name">iA Mono</span>
                <span className="font-choice-sub">Monospaced</span>
              </button>

              <button
                className={`font-choice-btn font-preview-serif ${settings.fontFamily === 'serif' ? 'active' : ''}`}
                onClick={() => update('fontFamily', 'serif')}
              >
                <span className="font-choice-name">Newsreader</span>
                <span className="font-choice-sub">Serif</span>
              </button>

              <button
                className={`font-choice-btn font-preview-sans ${settings.fontFamily === 'sans' ? 'active' : ''}`}
                onClick={() => update('fontFamily', 'sans')}
              >
                <span className="font-choice-name">Inter</span>
                <span className="font-choice-sub">Clean Sans</span>
              </button>
            </div>

            {/* Font Size slider */}
            <div className="setting-row">
              <div className="setting-label-col">
                <span className="setting-label">Font Size</span>
                <span className="setting-value">{settings.fontSize}px</span>
              </div>
              <input
                type="range"
                min="16"
                max="28"
                step="1"
                value={settings.fontSize}
                onChange={(e) => update('fontSize', parseInt(e.target.value, 10))}
                className="range-slider"
              />
            </div>

            {/* Page Width */}
            <div className="setting-row">
              <div className="setting-label-col">
                <span className="setting-label">Page Width</span>
              </div>
              <div className="segmented-control">
                <button
                  className={`segment-btn ${settings.lineWidth === 'narrow' ? 'active' : ''}`}
                  onClick={() => update('lineWidth', 'narrow')}
                >
                  Narrow
                </button>
                <button
                  className={`segment-btn ${settings.lineWidth === 'normal' ? 'active' : ''}`}
                  onClick={() => update('lineWidth', 'normal')}
                >
                  Normal
                </button>
                <button
                  className={`segment-btn ${settings.lineWidth === 'wide' ? 'active' : ''}`}
                  onClick={() => update('lineWidth', 'wide')}
                >
                  Wide
                </button>
              </div>
            </div>
          </div>

          {/* Section: Themes */}
          <div className="settings-section">
            <div className="settings-section-title">
              <Palette size={15} />
              <span>Appearance</span>
            </div>

            <div className="theme-picker-grid">
              <button
                className={`theme-card theme-day ${settings.theme === 'day' ? 'active' : ''}`}
                onClick={() => update('theme', 'day')}
              >
                <div className="theme-swatch swatch-day" />
                <span>Day</span>
              </button>

              <button
                className={`theme-card theme-sepia ${settings.theme === 'sepia' ? 'active' : ''}`}
                onClick={() => update('theme', 'sepia')}
              >
                <div className="theme-swatch swatch-sepia" />
                <span>Sepia</span>
              </button>

              <button
                className={`theme-card theme-night ${settings.theme === 'night' ? 'active' : ''}`}
                onClick={() => update('theme', 'night')}
              >
                <div className="theme-swatch swatch-night" />
                <span>Night</span>
              </button>

              <button
                className={`theme-card theme-pure-black ${settings.theme === 'pure-black' ? 'active' : ''}`}
                onClick={() => update('theme', 'pure-black')}
              >
                <div className="theme-swatch swatch-pure-black" />
                <span>OLED Black</span>
              </button>
            </div>
          </div>

          {/* Section: Audio Keystrokes */}
          <div className="settings-section">
            <div className="settings-section-title">
              <Volume2 size={15} />
              <span>Keystroke Sound</span>
            </div>

            <div className="sound-picker-grid">
              {[
                { id: 'typewriter', label: 'Soft Tactile' },
                { id: 'mechanical', label: 'Quiet Mechanical' },
                { id: 'off', label: 'Muted (Off)' }
              ].map((snd) => (
                <button
                  key={snd.id}
                  className={`sound-btn ${settings.soundEffect === snd.id ? 'active' : ''}`}
                  onClick={() => update('soundEffect', snd.id)}
                >
                  {snd.label}
                </button>
              ))}
            </div>
            <p className="sound-credits">
              Keystroke samples: eklee &amp; qubodup (CC BY 3.0)
            </p>
          </div>

          <div className="settings-section">
            <div className="settings-section-title">
              <HardDrive size={15} />
              <span>Backup & Recovery</span>
            </div>

            <div className="storage-panel">
              <div className="storage-copy">
                <span className="setting-label">Backup file</span>
                <span className="setting-value">
                  {backupStatus === 'connected' && 'Connected and updating automatically'}
                  {backupStatus === 'permission-needed' && 'Permission needed to resume backups'}
                  {backupStatus === 'not-connected' && 'Not connected'}
                  {backupStatus === 'unsupported' && 'Use Chrome or Edge to connect a file'}
                  {backupStatus === 'checking' && 'Checking backup status...'}
                  {backupStatus === 'error' && 'Backup needs attention'}
                </span>
              </div>
              <button
                className="btn-secondary"
                onClick={() => onConnectBackup({ forceNewPicker: backupStatus === 'connected' })}
                disabled={backupStatus === 'unsupported'}
              >
                <HardDrive size={14} />
                {backupStatus === 'connected' ? 'Change file' : 'Choose file'}
              </button>
            </div>

            <button className="history-button" onClick={onOpenHistory}>
              <span>
                <strong>Version history</strong>
                <small>Up to 100 recent browser snapshots</small>
              </span>
              <History size={16} />
            </button>

            <button className="history-button" onClick={onRestoreBackup}>
              <span>
                <strong>Restore backup file</strong>
                <small>Replace this workspace from a saved Writer backup</small>
              </span>
              <FolderOpen size={16} />
            </button>
          </div>

          {/* Section: Shortcuts */}
          <div className="settings-section">
            <div className="settings-section-title">
              <Command size={15} />
              <span>Keyboard Shortcuts</span>
            </div>

            <div className="shortcuts-list">
              <div className="shortcut-row">
                <span>Toggle Documents Sidebar</span>
                <kbd>⌘ / Ctrl + \</kbd>
              </div>
              <div className="shortcut-row">
                <span>Cycle Focus Mode</span>
                <kbd>⌘ / Ctrl + F</kbd>
              </div>
              <div className="shortcut-row">
                <span>Toggle Typewriter Mode</span>
                <kbd>⌘ / Ctrl + T</kbd>
              </div>
              <div className="shortcut-row">
                <span>Syntax Inspector</span>
                <kbd>⌘ / Ctrl + ⇧ + H</kbd>
              </div>
              <div className="shortcut-row">
                <span>New Document</span>
                <kbd>⌘ / Ctrl + ⇧ + N</kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
