import test from 'node:test';
import assert from 'node:assert/strict';

import { YieldedTrie } from '../src/index.js';

test('insert returns true for new words and false for duplicates', () => {
  const trie = new YieldedTrie();
  assert.equal(trie.insert('apple'), true);
  assert.equal(trie.insert('apple'), false);
  assert.equal(trie.size(), 1);
});

test('insert rejects empty and non-string input', () => {
  const trie = new YieldedTrie();
  assert.equal(trie.insert(''), false);
  assert.equal(trie.insert(null), false);
  assert.equal(trie.insert(42), false);
  assert.equal(trie.size(), 0);
});

test('has distinguishes exact membership from prefix membership', () => {
  const trie = new YieldedTrie();
  trie.insert('apple');
  assert.equal(trie.has('apple'), true);
  assert.equal(trie.has('app'), false);
  assert.equal(trie.hasPrefix('app'), true);
  trie.insert('app');
  assert.equal(trie.has('app'), true);
});

test('hasPrefix on the empty string is true even for an empty trie', () => {
  const trie = new YieldedTrie();
  assert.equal(trie.hasPrefix(''), true);
  assert.equal(trie.has(''), false);
  trie.insert('x');
  assert.equal(trie.hasPrefix(''), true);
});

test('hasPrefix returns false for a path that was never inserted', () => {
  const trie = new YieldedTrie();
  trie.insert('apple');
  assert.equal(trie.hasPrefix('apx'), false);
  assert.equal(trie.hasPrefix('applepie'), false);
});

test('delete removes a word and reports whether it was present', () => {
  const trie = new YieldedTrie();
  trie.insert('apple');
  assert.equal(trie.delete('apple'), true);
  assert.equal(trie.delete('apple'), false);
  assert.equal(trie.has('apple'), false);
  assert.equal(trie.hasPrefix('app'), false);
  assert.equal(trie.size(), 0);
});

test('delete of a shared prefix keeps the longer word alive', () => {
  const trie = new YieldedTrie();
  trie.insert('app');
  trie.insert('apple');
  assert.equal(trie.delete('app'), true);
  assert.equal(trie.has('app'), false);
  assert.equal(trie.has('apple'), true);
  assert.equal(trie.hasPrefix('app'), true);
  assert.equal(trie.size(), 1);
});

test('delete prunes nodes so a removed branch stops answering prefixes', () => {
  const trie = new YieldedTrie();
  trie.insert('car');
  trie.insert('cat');
  trie.delete('car');
  assert.equal(trie.hasPrefix('car'), false);
  assert.equal(trie.hasPrefix('ca'), true);
  assert.equal(trie.hasPrefix('cat'), true);
});

test('delete of a missing word leaves the trie untouched', () => {
  const trie = new YieldedTrie();
  trie.insert('apple');
  assert.equal(trie.delete('app'), false);
  assert.equal(trie.delete('apples'), false);
  assert.equal(trie.delete(''), false);
  assert.equal(trie.size(), 1);
});

test('words returns the whole set in sorted order', () => {
  const trie = new YieldedTrie();
  trie.insert('banana');
  trie.insert('apple');
  trie.insert('app');
  assert.deepEqual(trie.words(), ['app', 'apple', 'banana']);
});

test('wordsWithPrefix narrows to a subtree and stays sorted', () => {
  const trie = new YieldedTrie();
  trie.insert('app');
  trie.insert('apple');
  trie.insert('apply');
  trie.insert('banana');
  assert.deepEqual(trie.wordsWithPrefix('app'), ['app', 'apple', 'apply']);
  assert.deepEqual(trie.wordsWithPrefix('appl'), ['apple', 'apply']);
  assert.deepEqual(trie.wordsWithPrefix(''), ['app', 'apple', 'apply', 'banana']);
  assert.deepEqual(trie.wordsWithPrefix('zzz'), []);
});

test('wordsWithPrefix returns an empty array for non-string input', () => {
  const trie = new YieldedTrie();
  trie.insert('apple');
  assert.deepEqual(trie.wordsWithPrefix(null), []);
  assert.deepEqual(trie.wordsWithPrefix(7), []);
});

test('unicode characters are treated as single code points', () => {
  const trie = new YieldedTrie();
  trie.insert('caf\u00e9');
  trie.insert('cafeteria');
  assert.equal(trie.has('caf\u00e9'), true);
  assert.equal(trie.hasPrefix('caf'), true);
  assert.deepEqual(trie.wordsWithPrefix('caf'), ['cafeteria', 'caf\u00e9']);
});

test('reinserting after delete works and restores size', () => {
  const trie = new YieldedTrie();
  trie.insert('dog');
  trie.delete('dog');
  assert.equal(trie.size(), 0);
  assert.equal(trie.insert('dog'), true);
  assert.equal(trie.size(), 1);
  assert.equal(trie.has('dog'), true);
});
