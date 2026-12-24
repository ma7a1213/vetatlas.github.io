/* VetAtlas public catalog search, with no network, credentials or medical inference. */
((root) => {
  'use strict';
  function normalize(value) {
    const input = String(value ?? '').toLowerCase();
    // Most catalog clinical prose is ASCII. Keep that hot path simple and
    // avoid per-character normalization for large multilingual catalogs.
    if (/^[\x00-\x7f]*$/.test(input)) return input.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g,' ').trim();
    return input.normalize('NFKC')
      .replace(/(?:\p{Script=Latin}\p{M}*)+/gu, text => text.normalize('NFD').replace(/\p{M}/gu, ''))
      .replace(/[\u0640\u064b-\u0652\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[كک]/g, 'ک')
      .replace(/[يىی]/g, 'ی')
      .replace(/ة/g, 'ه')
      .replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) - (d <= '٩' ? 0x0660 : 0x06f0)))
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  // Preserve distinct Kurdish letters (ڕ, ڵ, ۆ, ێ, ە). Map only common keyboard equivalents.
  function terms(query) {
    return normalize(String(query ?? '').slice(0, 150)).split(' ').filter(Boolean).slice(0, 10);
  }
  const list = value => Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
  const strings = value => typeof value === 'string' ? [value] : Object.values(value || {}).filter(x => typeof x === 'string');
  const tokens = text => [...new Set(text.split(' ').filter(Boolean))];

  // Damerau-Levenshtein with an adjacent transposition, bounded by token length and distance.
  function distance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    if (a === b) return 0;
    let prevPrev, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      let min = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          v = Math.min(v, prevPrev[j - 2] + 1);
        }
        row.push(v); min = Math.min(min, v);
      }
      if (min > limit) return limit + 1;
      prevPrev = prev; prev = row;
    }
    return prev[b.length];
  }

  function createEngine(diseases, metadata = {}, repair = String) {
    const normalizedValues = new Map();
    const value = x => {
      const raw = typeof x === 'string' ? x : String(x ?? '');
      let v = normalizedValues.get(raw);
      if (v !== undefined) return v;
      v = normalize(repair(raw));
      if (normalizedValues.size < 4096) normalizedValues.set(raw, v);
      return v;
    };
    const metaMemo = Object.fromEntries(['symptom','type','system','animal'].map(key => [key, new Map()]));
    const metaValue = (key, id) => {
      const memo = metaMemo[key];
      if (!memo.has(id)) memo.set(id, strings(metadata[key]?.(id)));
      return memo.get(id);
    };
    const index = diseases.map((d, ordinal) => {
      const names = [...strings(d.name), ...list(d.aliases), d.id].map(value).filter(Boolean);
      const nameWords = tokens(names.join(' '));
      const signs = [...list(d.symptoms), ...list(d.symptomTags).flatMap(id => [id, ...metaValue('symptom', id)])].map(value).join(' ');
      const other = [...strings(d.summary), d.causativeAgent, d.affected,
        ...metaValue('type', d.type), ...list(d.systems).flatMap(id => metaValue('system', id)),
        ...metaValue('animal', d.animal)
      ].map(value).join(' ');
      return { d, ordinal, names, nameWords, signs, signWords: new Set(tokens(signs)), other,
        otherWords: new Set(tokens(other)), nameSet: new Set(nameWords) };
    });
    normalizedValues.clear();
    const recentQueries = new Map(); // in-memory bounded LRU within this catalog snapshot
    const lookup = (item, word) => {
      if (item.nameSet.has(word)) return 95;
      if (word.length >= 2 && item.nameWords.some(w => w.startsWith(word))) return 68;
      if (item.signWords.has(word)) return 52;
      if (item.otherWords.has(word)) return 28;
      if (word.length >= 3 && item.names.some(n => n.includes(word))) return 44;
      if (word.length >= 3 && item.signs.includes(word)) return 24;
      if (word.length >= 3 && item.other.includes(word)) return 12;
      return 0;
    };
    function search(query, animal = 'all') {
      const words = terms(query);
      if (!words.length) return [];
      const phrase = words.join(' ');
      const key = animal + ':' + phrase;
      if (recentQueries.has(key)) {
        const cached = recentQueries.get(key); recentQueries.delete(key); recentQueries.set(key, cached); return cached;
      }
      const scoped = index.filter(item => animal === 'all' || item.d.animal === animal);
      const hits = [];
      for (const i of scoped) {
        const scores = words.map(word => lookup(i, word));
        if (scores.some(score => !score)) continue;
        const exact = i.names.some(n => n === phrase);
        const prefix = i.names.some(n => n.startsWith(phrase));
        hits.push({ disease: i.d, score: scores.reduce((s, v) => s + v, 0) + (exact ? 500 : prefix ? 150 : 0), ordinal: i.ordinal, fuzzy: false });
      }
      // Fuzzy fallback is only used when no exact/partial records match; it never
      // interprets or corrects free-text clinical signs into a diagnosis.
      if (!hits.length && words.every(word => word.length >= 2)) {
        const vocabulary = new Map();
        for (const word of words) {
          // Conservative edit tolerance for disease titles/aliases only.
          if (word.length < 4 || word.length > 30 || /\d/.test(word)) continue;
          const limit = word.length >= 8 ? 2 : 1;
          const matched = new Map();
          for (const i of scoped) for (const candidate of i.nameWords) {
            if (candidate.length > 30 || matched.has(candidate)) continue;
            const edits = Math.abs(candidate.length - word.length) <= limit ? distance(word, candidate, limit) : limit + 1;
            matched.set(candidate, edits <= limit ? edits : 0);
          }
          vocabulary.set(word, matched);
        }
        for (const i of scoped) {
          let score = 0, corrected = false;
          for (const word of words) {
            const direct = lookup(i, word);
            if (direct) { score += direct; continue; }
            const matches = vocabulary.get(word);
            const edits = matches ? i.nameWords.map(w => matches.get(w)).filter(n => n > 0) : [];
            if (!edits.length) { score = 0; break; }
            score += 34 - Math.min(...edits) * 7; corrected = true;
          }
          if (score && corrected) hits.push({ disease: i.d, score, ordinal: i.ordinal, fuzzy: true });
        }
      }
      hits.sort((a, b) => b.score - a.score || a.ordinal - b.ordinal);
      recentQueries.set(key, hits);
      if (recentQueries.size > 32) recentQueries.delete(recentQueries.keys().next().value);
      return hits;
    }
    return { search };
  }

  // Return text segments, not HTML. The caller escapes every segment.
  // Only exact word substrings are marked; fuzzy suggestions never pretend to be exact.
  function highlight(text, query) {
    const words = terms(query);
    return String(text ?? '').split(/(\s+|[^\p{L}\p{N}\p{M}]+)/gu).filter(Boolean).map(part => {
      const normalizedPart = normalize(part);
      return { text: part, match: Boolean(normalizedPart && words.some(word => normalizedPart.includes(word))) };
    });
  }

  const api = { normalize, terms, createEngine, distance, highlight };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VetAtlasSearch = Object.freeze(api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
