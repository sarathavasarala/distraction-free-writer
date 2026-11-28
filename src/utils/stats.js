/**
 * Computes live document statistics
 */
export function calculateStats(text) {
  if (!text || !text.trim()) {
    return {
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingTimeMin: 0,
      speakingTimeMin: 0,
    };
  }

  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  
  // Sentences (split by ., !, ? followed by space or end)
  const sentences = trimmed ? (trimmed.match(/[^.!?]+[.!?]+(\s|$)/g) || [trimmed]).length : 0;
  
  // Paragraphs (split by double newlines or non-empty lines)
  const paragraphs = text.split(/\n+/).filter(line => line.trim().length > 0).length;

  // Average silent reading speed is ~225 words per minute
  const readingTimeMin = Math.max(1, Math.ceil(words / 225));
  
  // Average speaking pace is ~135 words per minute
  const speakingTimeMin = Math.max(1, Math.ceil(words / 135));

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingTimeMin: words === 0 ? 0 : readingTimeMin,
    speakingTimeMin: words === 0 ? 0 : speakingTimeMin,
  };
}
