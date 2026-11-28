import React from 'react';
import { X, Sparkles, AlertCircle } from 'lucide-react';
import { getPosStats } from '../utils/nlp';

export default function SyntaxModal({
  isOpen,
  onClose,
  content,
  settings,
  onUpdateSettings,
}) {
  if (!isOpen) return null;

  const { syntaxHighlight } = settings;
  const stats = getPosStats(content);

  const toggleMaster = (enabled) => {
    onUpdateSettings({
      ...settings,
      syntaxHighlight: {
        ...syntaxHighlight,
        enabled,
      }
    });
  };

  const toggleTag = (tag) => {
    onUpdateSettings({
      ...settings,
      syntaxHighlight: {
        ...syntaxHighlight,
        enabled: true,
        [tag]: !syntaxHighlight[tag],
      }
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container syntax-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Sparkles size={18} className="modal-icon" />
            <h3 className="modal-title">Syntax Highlight & Style</h3>
          </div>
          <button className="btn-icon-subtle" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="syntax-master-toggle">
            <label className="toggle-switch-label">
              <span className="toggle-title">Enable Syntax Highlighting</span>
              <input
                type="checkbox"
                checked={syntaxHighlight.enabled}
                onChange={(e) => toggleMaster(e.target.checked)}
                className="toggle-switch-input"
              />
              <span className="toggle-slider" />
            </label>
          </div>

          <p className="syntax-description">
            Highlighting parts of speech exposes the syntactic rhythm of your prose. Clean, punchy writing favors strong verbs and nouns over excessive adjectives and adverbs.
          </p>

          <div className="pos-grid">
            {/* Nouns */}
            <div 
              className={`pos-card pos-card-noun ${syntaxHighlight.nouns && syntaxHighlight.enabled ? 'active' : ''}`}
              onClick={() => toggleTag('nouns')}
            >
              <div className="pos-card-header">
                <span className="pos-indicator pos-noun-dot" />
                <span className="pos-name">Nouns</span>
              </div>
              <div className="pos-count">{stats.nouns}</div>
            </div>

            {/* Verbs */}
            <div 
              className={`pos-card pos-card-verb ${syntaxHighlight.verbs && syntaxHighlight.enabled ? 'active' : ''}`}
              onClick={() => toggleTag('verbs')}
            >
              <div className="pos-card-header">
                <span className="pos-indicator pos-verb-dot" />
                <span className="pos-name">Verbs</span>
              </div>
              <div className="pos-count">{stats.verbs}</div>
            </div>

            {/* Adjectives */}
            <div 
              className={`pos-card pos-card-adj ${syntaxHighlight.adjectives && syntaxHighlight.enabled ? 'active' : ''}`}
              onClick={() => toggleTag('adjectives')}
            >
              <div className="pos-card-header">
                <span className="pos-indicator pos-adj-dot" />
                <span className="pos-name">Adjectives</span>
              </div>
              <div className="pos-count">{stats.adjectives}</div>
            </div>

            {/* Adverbs */}
            <div 
              className={`pos-card pos-card-adv ${syntaxHighlight.adverbs && syntaxHighlight.enabled ? 'active' : ''}`}
              onClick={() => toggleTag('adverbs')}
            >
              <div className="pos-card-header">
                <span className="pos-indicator pos-adv-dot" />
                <span className="pos-name">Adverbs</span>
              </div>
              <div className="pos-count">{stats.adverbs}</div>
            </div>

            {/* Conjunctions & Prepositions */}
            <div 
              className={`pos-card pos-card-conj ${syntaxHighlight.conjunctions && syntaxHighlight.enabled ? 'active' : ''}`}
              onClick={() => toggleTag('conjunctions')}
            >
              <div className="pos-card-header">
                <span className="pos-indicator pos-conj-dot" />
                <span className="pos-name">Conj. &amp; Prep.</span>
              </div>
              <div className="pos-count">{stats.conjunctions ?? 0}</div>
            </div>

            {/* Clichés & Fillers */}
            <div 
              className={`pos-card pos-card-cliche ${syntaxHighlight.cliches && syntaxHighlight.enabled ? 'active' : ''}`}
              onClick={() => toggleTag('cliches')}
            >
              <div className="pos-card-header">
                <span className="pos-indicator pos-cliche-dot" />
                <span className="pos-name">Filler Words</span>
              </div>
              <div className="pos-count">{stats.cliches}</div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button 
            className="btn-primary" 
            onClick={() => {
              toggleMaster(!syntaxHighlight.enabled);
            }}
          >
            {syntaxHighlight.enabled ? 'Disable All Syntax' : 'Highlight All Active'}
          </button>
        </div>
      </div>
    </div>
  );
}
