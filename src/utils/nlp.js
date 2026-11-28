import nlp from 'compromise';

// Common English filler words, clichés, and weak phrases
const FILLER_AND_WEAK_WORDS = [
  'very', 'really', 'literally', 'basically', 'actually', 'totally',
  'absolutely', 'simply', 'just', 'essentially', 'obviously',
  'kind of', 'sort of', 'in order to', 'due to the fact that',
  'at the end of the day', 'for all intents and purposes',
  'needless to say', 'it goes without saying', 'at this point in time',
  'first and foremost', 'each and every', 'as a matter of fact'
];

// Sort longest-first so multi-word phrases win over any shorter overlap.
const FILLER_REGEX = new RegExp(
  `\\b(${[...FILLER_AND_WEAK_WORDS]
    .sort((a, b) => b.length - a.length)
    .map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'))
    .join('|')})\\b`,
  'gi'
);

/**
 * Finds all single-word and multi-word filler/cliché character spans in text.
 */
function findFillerSpans(text) {
  const spans = [];
  if (!text) return spans;

  FILLER_REGEX.lastIndex = 0;
  let match;
  while ((match = FILLER_REGEX.exec(text)) !== null) {
    spans.push({
      from: match.index,
      to: match.index + match[0].length,
      text: match[0],
    });
  }
  return spans;
}

/**
 * Determines the active POS highlight category for a Compromise term.
 */
function classifyTermPos(tags, activePosFilters) {
  if (activePosFilters.nouns && (tags.includes('Noun') || tags.includes('ProperNoun') || tags.includes('Singular') || tags.includes('Plural'))) {
    return 'noun';
  }
  if (activePosFilters.verbs && (tags.includes('Verb') || tags.includes('Auxiliary') || tags.includes('Modal') || tags.includes('Infinitive') || tags.includes('PastTense') || tags.includes('PresentTense'))) {
    return 'verb';
  }
  if (activePosFilters.adjectives && (tags.includes('Adjective') || tags.includes('Comparable'))) {
    return 'adj';
  }
  if (activePosFilters.adverbs && tags.includes('Adverb')) {
    return 'adv';
  }
  if (activePosFilters.conjunctions && (tags.includes('Conjunction') || tags.includes('Preposition'))) {
    return 'conj';
  }
  return null;
}

/**
 * Analyzes text and returns structured tokens with POS tags, style alerts, and offsets.
 * Uses Compromise NLP for linguistic tagging and unified filler/cliché matching.
 */
export function analyzeSyntax(text, activePosFilters = {}) {
  if (!text || text.trim() === '') return [];

  const doc = nlp(text);
  const json = doc.json({ terms: true });
  const fillerSpans = activePosFilters.cliches ? findFillerSpans(text) : [];

  const tokens = [];
  let cursor = 0;
  let fillerIndex = 0;
  let lastEmittedTo = -1;

  for (const sentence of json) {
    if (!sentence.terms) continue;

    for (const term of sentence.terms) {
      const rawText = term.text || '';
      const pre = term.pre || '';
      const post = term.post || '';
      const tags = term.tags || [];

      if (!rawText) {
        cursor += pre.length + post.length;
        continue;
      }

      let from = cursor + pre.length;
      if (!text.startsWith(rawText, from)) {
        const found = text.indexOf(rawText, cursor);
        if (found === -1) {
          cursor += pre.length + rawText.length + post.length;
          continue;
        }
        from = found;
      }
      const to = from + rawText.length;
      cursor = to + post.length;

      // Flush any filler spans that strictly precede this term
      while (fillerIndex < fillerSpans.length && fillerSpans[fillerIndex].to <= from) {
        const span = fillerSpans[fillerIndex++];
        if (span.from >= lastEmittedTo) {
          tokens.push({ pre: '', text: span.text, post: '', posType: 'cliche', from: span.from, to: span.to });
          lastEmittedTo = span.to;
        }
      }

      // Skip terms already covered by a previously emitted multi-word cliché span
      if (from < lastEmittedTo) continue;

      // Check if this term starts or overlaps the next filler/cliché span
      if (fillerIndex < fillerSpans.length && from < fillerSpans[fillerIndex].to && to > fillerSpans[fillerIndex].from) {
        const span = fillerSpans[fillerIndex++];
        tokens.push({ pre, text: span.text, post: '', posType: 'cliche', from: span.from, to: span.to });
        lastEmittedTo = span.to;
        continue;
      }

      const posType = classifyTermPos(tags, activePosFilters);
      tokens.push({ pre, text: rawText, post, posType, from, to });
      lastEmittedTo = to;
    }
  }

  while (fillerIndex < fillerSpans.length) {
    const span = fillerSpans[fillerIndex++];
    if (span.from >= lastEmittedTo) {
      tokens.push({ pre: '', text: span.text, post: '', posType: 'cliche', from: span.from, to: span.to });
      lastEmittedTo = span.to;
    }
  }

  return tokens;
}

/**
 * Returns part-of-speech statistics for current document
 */
export function getPosStats(text) {
  if (!text || !text.trim()) {
    return { nouns: 0, verbs: 0, adjectives: 0, adverbs: 0, conjunctions: 0, cliches: 0 };
  }

  const doc = nlp(text);
  const nouns = doc.nouns().length;
  const verbs = doc.verbs().length;
  const adjectives = doc.adjectives().length;
  const adverbs = doc.adverbs().length;
  const conjunctions = doc.match('(#Conjunction|#Preposition)').length;
  const cliches = findFillerSpans(text).length;

  return { nouns, verbs, adjectives, adverbs, conjunctions, cliches };
}
