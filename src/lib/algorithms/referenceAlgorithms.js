export function normalizeDoi(input = '') {
  return String(input).trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').toLowerCase();
}

export function validDoi(input = '') {
  return /^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i.test(normalizeDoi(input));
}

export function normalizeTitle(input = '') {
  return String(input).normalize('NFKC').toLocaleLowerCase('en').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

export function normalizeIsbn(input = '') {
  return String(input).replace(/[\s-]/g, '').toUpperCase();
}

export function validIsbn(input = '') {
  const value = normalizeIsbn(input);
  if (/^\d{9}[\dX]$/.test(value)) {
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += (10 - i) * (value[i] === 'X' ? 10 : Number(value[i]));
    return sum % 11 === 0;
  }
  if (/^\d{13}$/.test(value)) {
    const sum = [...value].slice(0, 12).reduce((n, digit, i) => n + Number(digit) * (i % 2 ? 3 : 1), 0);
    return (10 - (sum % 10)) % 10 === Number(value[12]);
  }
  return false;
}

export function completeness(reference = {}) {
  const fields = ['title', 'author', 'issued', 'type'];
  const present = fields.filter(key => {
    const value = reference[key];
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  });
  return { present: present.length, total: fields.length, missing: fields.filter(key => !present.includes(key)) };
}

export function duplicateFingerprint(reference = {}) {
  return [normalizeTitle(reference.title), String(reference.issued || '').slice(0, 4), normalizeTitle(reference.author?.[0]?.family || reference.author || '')].join('|');
}

export function titleSimilarity(a = '', b = '') {
  const left = normalizeTitle(a);
  const right = normalizeTitle(b);
  if (left === right) return 1000;
  if (!left || !right) return 0;
  const x = new Set(left.split(' '));
  const y = new Set(right.split(' '));
  const intersection = [...x].filter(word => y.has(word)).length;
  return Math.floor((2000 * intersection) / (x.size + y.size));
}

export function createReference(fields = {}) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `ref-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: fields.type || 'article-journal',
    title: fields.title || '',
    author: fields.author || [],
    issued: fields.issued || '',
    DOI: fields.DOI || '',
    URL: fields.URL || '',
    notes: fields.notes || '',
    tags: fields.tags || [],
    provenance: Object.fromEntries(Object.keys(fields).map(key => [key, 'manually-entered'])),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}