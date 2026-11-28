const STORAGE_KEY = 'ia_writer_documents';
const ACTIVE_DOC_KEY = 'ia_writer_active_doc_id';
const SETTINGS_KEY = 'ia_writer_settings';

const DEFAULT_DOCUMENTS = [
  {
    id: 'doc-welcome',
    title: 'Untitled',
    content: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
];

export const DEFAULT_SETTINGS = {
  theme: 'day', // 'day' | 'sepia' | 'night' | 'pure-black'
  fontFamily: 'ia-quattro', // 'ia-quattro' | 'ia-duo' | 'ia-mono' | 'serif' | 'sans'
  fontSize: 19, // 16px to 26px
  lineWidth: 'normal', // 'narrow' (560px) | 'normal' (680px) | 'wide' (840px) | 'full'
  focusMode: 'none', // 'none' | 'sentence' | 'paragraph'
  typewriterMode: true,
  pinChrome: false,
  sidebarPinned: false,
  sidebarOpen: false,
  soundEffect: 'typewriter', // 'typewriter' | 'mechanical' | 'soft' | 'off'
  showLineNumbers: false,
  syntaxHighlight: {
    enabled: false,
    nouns: true,
    verbs: true,
    adjectives: true,
    adverbs: true,
    conjunctions: false,
    cliches: true,
  }
};

export function loadDocuments() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Failed to load documents from localStorage:', e);
  }
  saveDocuments(DEFAULT_DOCUMENTS);
  return DEFAULT_DOCUMENTS;
}

export function saveDocuments(docs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch (e) {
    console.error('Failed to save documents:', e);
  }
}

export function loadActiveDocId() {
  try {
    return localStorage.getItem(ACTIVE_DOC_KEY) || 'doc-welcome';
  } catch {
    return 'doc-welcome';
  }
}

export function saveActiveDocId(id) {
  try {
    localStorage.setItem(ACTIVE_DOC_KEY, id);
  } catch (e) {
    console.error('Failed to save active doc id:', e);
  }
}

export function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error('Failed to load settings:', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

/**
 * File Export Utilities
 */
export function exportFile(doc, format = 'md') {
  let mimeType = 'text/markdown';
  let extension = 'md';
  let content = doc.content;

  if (format === 'txt') {
    mimeType = 'text/plain';
    extension = 'txt';
    // Strip markdown formatting for plain text
    content = doc.content.replace(/^[#>-]+\s*/gm, '').replace(/[*_`]/g, '');
  } else if (format === 'html') {
    mimeType = 'text/html';
    extension = 'html';
    content = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(doc.title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.7; max-width: 700px; margin: 40px auto; padding: 0 20px; color: #111; }
    h1, h2, h3 { margin-top: 1.5em; }
    blockquote { border-left: 3px solid #ccc; margin-left: 0; padding-left: 1rem; color: #555; }
    code { background: #f0f0f0; padding: 2px 5px; border-radius: 3px; font-family: monospace; }
    pre { background: #f5f5f5; padding: 1rem; border-radius: 6px; overflow-x: auto; }
  </style>
</head>
<body>
  ${markdownToSimpleHtml(doc.content)}
</body>
</html>`;
  }

  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const sanitizedTitle = (doc.title || 'untitled').replace(/[/\\?%*:|"<>]/g, '-').trim();
  a.download = `${sanitizedTitle || 'document'}.${extension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  return (str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[m]);
}

function markdownToSimpleHtml(md) {
  if (!md) return '';
  let html = escapeHtml(md);
  
  // Headers
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  
  // Blockquotes
  html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');
  
  // Bold & Italic
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/`(.*?)`/g, '<code>$1</code>');
  
  // Paragraphs
  html = html.split(/\n\n+/).map(p => {
    if (p.startsWith('<h') || p.startsWith('<blockquote') || p.startsWith('<pre')) return p;
    return `<p>${p.replace(/\n/g, '<br/>')}</p>`;
  }).join('\n');

  return html;
}
