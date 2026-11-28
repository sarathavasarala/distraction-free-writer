import nlp from 'compromise';

// Common English filler words, clichés, and weak phrases
const FILLER_AND_WEAK_WORDS = new Set([
  'very', 'really', 'literally', 'basically', 'actually', 'totally',
  'absolutely', 'simply', 'just', 'essentially', 'obviously',
  'kind of', 'sort of', 'in order to', 'due to the fact that',
  'at the end of the day', 'for all intents and purposes',
  'needless to say', 'it goes without saying', 'at this point in time',
  'first and foremost', 'each and every', 'as a matter of fact'
]);

/**
 * Analyzes text and returns structured tokens with POS tags and style alerts.
 * Uses Compromise NLP for accurate linguistic tagging.
 */
export function analyzeSyntax(text, activePosFilters = {}) {
  if (!text || text.trim() === '') return [];

  // Parse text with compromise
  const doc = nlp(text);
  const json = doc.json({ terms: true });
  
  const tokens = [];
  
  // Track matched terms
  for (const sentence of json) {
    if (!sentence.terms) continue;
    
    for (const term of sentence.terms) {
      const rawText = term.text || '';
      const pre = term.pre || '';
      const post = term.post || '';
      const tags = term.tags || [];
      const lower = rawText.toLowerCase().trim();

      let posType = null;

      // Check Clichés & Weak words first if active
      if (activePosFilters.cliches && FILLER_AND_WEAK_WORDS.has(lower)) {
        posType = 'cliche';
      } else if (activePosFilters.nouns && (tags.includes('Noun') || tags.includes('ProperNoun') || tags.includes('Singular') || tags.includes('Plural'))) {
        posType = 'noun';
      } else if (activePosFilters.verbs && (tags.includes('Verb') || tags.includes('Auxiliary') || tags.includes('Modal') || tags.includes('Infinitive') || tags.includes('PastTense') || tags.includes('PresentTense'))) {
        posType = 'verb';
      } else if (activePosFilters.adjectives && (tags.includes('Adjective') || tags.includes('Comparable'))) {
        posType = 'adj';
      } else if (activePosFilters.adverbs && (tags.includes('Adverb'))) {
        posType = 'adv';
      } else if (activePosFilters.conjunctions && (tags.includes('Conjunction') || tags.includes('Preposition'))) {
        posType = 'conj';
      }

      tokens.push({
        pre,
        text: rawText,
        post,
        posType,
      });
    }
  }

  return tokens;
}

/**
 * Returns part-of-speech statistics for current document
 */
export function getPosStats(text) {
  if (!text || !text.trim()) {
    return { nouns: 0, verbs: 0, adjectives: 0, adverbs: 0, cliches: 0 };
  }

  const doc = nlp(text);
  const nouns = doc.nouns().length;
  const verbs = doc.verbs().length;
  const adjectives = doc.adjectives().length;
  const adverbs = doc.adverbs().length;

  let cliches = 0;
  const lowerText = text.toLowerCase();
  for (const phrase of FILLER_AND_WEAK_WORDS) {
    if (phrase.includes(' ')) {
      const regex = new RegExp(`\\b${phrase}\\b`, 'gi');
      const matches = lowerText.match(regex);
      if (matches) cliches += matches.length;
    }
  }

  return { nouns, verbs, adjectives, adverbs, cliches };
}
