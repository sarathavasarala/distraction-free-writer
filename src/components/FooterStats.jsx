import React from 'react';
import { calculateStats } from '../utils/stats';
import { Check } from 'lucide-react';

export default function FooterStats({
  content,
  isChromeHidden,
  saveStatus,
}) {
  const stats = calculateStats(content);

  return (
    <footer className={`footer-stats ${isChromeHidden ? 'footer-dimmed' : ''}`}>
      <div className="stats-left">
        <span className="save-indicator" title={saveStatus || 'Saved in browser'}>
          <Check size={12} className="save-icon" />
          <span>{saveStatus || 'Saved'}</span>
        </span>
      </div>

      <div className="stats-center">
        <span className="stat-item">
          <strong>{stats.words.toLocaleString()}</strong> {stats.words === 1 ? 'word' : 'words'}
        </span>
        <span className="stat-separator">·</span>
        <span className="stat-item">
          <strong>{stats.characters.toLocaleString()}</strong> chars
        </span>
        <span className="stat-separator">·</span>
        <span className="stat-item">
          <strong>{stats.sentences.toLocaleString()}</strong> sentences
        </span>
        <span className="stat-separator">·</span>
        <span className="stat-item">
          <strong>{stats.readingTimeMin}</strong> min read
        </span>
      </div>

      <div className="stats-right">
        <span className="stat-muted">
          {stats.paragraphs} {stats.paragraphs === 1 ? 'paragraph' : 'paragraphs'}
        </span>
      </div>
    </footer>
  );
}
