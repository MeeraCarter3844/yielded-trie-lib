# yielded-trie-lib

A dynamic set of strings stored character by character, with prefix queries and deletion.

```js
import { YieldedTrie } from './src/index.js';

const trie = new YieldedTrie();
trie.insert('apple');
trie.insert('app');
trie.insert('banana');

trie.has('app');            // true

trie.hasPrefix('ap');       // true

trie.wordsWithPrefix('app'); // ['app', 'apple']

trie.delete('app');
trie.has('app');            // false

trie.has('apple');          // true
trie.size();                // 2
```

## Why this exists

A plain `Set` answers exact membership in constant time but cannot answer
"which words start with `app`?" without scanning every entry. A trie answers
both, at the cost of one node per distinct character prefix. The trade-off is
memory for query speed: the structure keeps a node for every prefix that has
ever been inserted, and prunes nodes on delete so the footprint tracks the
live set rather than the historical union of everything ever added.

This library is deliberately a set, not a multiset. Inserting the same word
twice does not change `size()`, and `delete()` returns `false` the second time.
If you need reference counts, wrap the class and keep the counts yourself.

## The awkward edge

The empty string is a prefix of everything. `hasPrefix('')` is therefore
`true` even on a fresh, empty trie, because the root node always exists. It is
not, however, a member: `has('')` is `false`, and `insert('')` is rejected.
This is the standard mathematical reading, and it is the one this library
implements.

## API

- `new YieldedTrie()`
- `insert(word)` — returns `true` if newly added, `false` if already present or if `word` is not a non-empty string.
- `has(word)` — exact membership.
- `hasPrefix(prefix)` — true if any member starts with `prefix`; `hasPrefix('')` is always `true`.
- `delete(word)` — returns `true` if the word was present and is now gone.
- `size()` — number of distinct stored words.
- `words()` — all stored words, sorted lexicographically.
- `wordsWithPrefix(prefix)` — stored words starting with `prefix`, sorted; `wordsWithPrefix('')` returns the whole set.

## Performance

The window keeps a bounded buffer, so `push` is constant time and memory does not
grow with the length of the stream. `peak` and `trough` are linear in the window
size, which is the trade that keeps `push` cheap.

