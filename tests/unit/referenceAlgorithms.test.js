import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDoi, validDoi, normalizeIsbn, validIsbn, normalizeTitle, completeness, titleSimilarity } from '../../src/lib/algorithms/referenceAlgorithms.js';

test('normalizes DOI resolver URLs', () => {
  assert.equal(normalizeDoi('https://doi.org/10.1000/ABC'), '10.1000/abc');
  assert.equal(validDoi('doi:10.1000/xyz'), true);
});
test('validates ISBN-10 and ISBN-13 checksums', () => {
  assert.equal(validIsbn('0-306-40615-2'), true);
  assert.equal(validIsbn('978-0-306-40615-7'), true);
  assert.equal(validIsbn('978-0-306-40615-8'), false);
  assert.equal(normalizeIsbn(' 0-306-40615-2 '), '0306406152');
});
test('normalizes titles and calculates stable similarity', () => {
  assert.equal(normalizeTitle('  A  Study—of Élan! '), 'a study of élan');
  assert.equal(titleSimilarity('A Study of Birds', 'A Study of Birds'), 1000);
  assert.equal(titleSimilarity('', 'A Study'), 0);
});
test('reports missing core metadata', () => {
  assert.deepEqual(completeness({ title: 'Field notes', type: 'book' }), {
    present: 2, total: 4, missing: ['author', 'issued']
  });
});