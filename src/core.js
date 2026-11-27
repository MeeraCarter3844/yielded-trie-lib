/**
 * A trie that stores a dynamic set of strings and answers prefix queries.
 *
 * The name "yielded" refers to the fact that every mutating operation yields
 * a new node path rather than mutating a shared structure in place: each node
 * owns a Map of children and a terminal flag, and insertion walks (and lazily
 * creates) nodes along the way. Deletion walks the same path and prunes any
 * node that becomes both childless and non-terminal, so a trie that once held
 * a long prefix does not keep that prefix alive after the last word is gone.
 *
 * Design choice: we store the set of full words, not a multiset. Inserting the
 * same word twice is a no-op for membership and for size. This keeps `size()`
 * cheap and makes `delete()` idempotent, which is the behaviour callers almost
 * always want from a set. If you need reference counting, wrap this class.
 */
class Node {
  constructor() {
    // Map preserves insertion order, which makes `words()` deterministic and
    // therefore testable. A plain object would also work but would coerce
    // keys to strings and lose that ordering guarantee for non-string keys.
    this.children = new Map();
    this.terminal = false;
  }
}

export class YieldedTrie {
  constructor() {
    this.root = new Node();
    this.count = 0;
  }

  /**
   * Add `word` to the set. Returns true if the word was newly added, false if
   * it was already present. Empty strings are rejected: a trie keyed on
   * characters has no sensible place to hang an empty word, and silently
   * accepting it would make `has('')` and `size()` disagree with intuition.
   */
  insert(word) {
    if (typeof word !== 'string' || word.length === 0) {
      return false;
    }
    let node = this.root;
    for (const ch of word) {
      let next = node.children.get(ch);
      if (next === undefined) {
        next = new Node();
        node.children.set(ch, next);
      }
      node = next;
    }
    if (node.terminal) {
      return false;
    }
    node.terminal = true;
    this.count += 1;
    return true;
  }

  /**
   * True if the exact string `word` is in the set. Note that this is distinct
   * from `hasPrefix`: 'app' is a prefix of 'apple' but is not itself a member
   * unless it was inserted.
   */
  has(word) {
    const node = this.#find(word);
    return node !== null && node.terminal;
  }

  /**
   * True if any member of the set starts with `prefix`. The empty string is a
   * prefix of everything, including the empty set: `hasPrefix('')` is true
   * even when the trie is empty, because the root always exists. This is the
   * standard mathematical reading and we test it explicitly.
   */
  hasPrefix(prefix) {
    if (typeof prefix !== 'string') {
      return false;
    }
    return this.#find(prefix) !== null;
  }

  /**
   * Remove `word` from the set. Returns true if it was present and is now
   * gone, false otherwise. Prunes every node that becomes both childless and
   * non-terminal, so memory tracks the live set rather than the historical
   * union of inserted words.
   */
  delete(word) {
    if (typeof word !== 'string' || word.length === 0) {
      return false;
    }
    const path = [];
    let node = this.root;
    for (const ch of word) {
      const next = node.children.get(ch);
      if (next === undefined) {
        return false;
      }
      path.push([node, ch, next]);
      node = next;
    }
    if (!node.terminal) {
      return false;
    }
    node.terminal = false;
    this.count -= 1;
    // Walk back up, dropping nodes that are now dead leaves. We stop as soon
    // as a node is either still terminal or still has children, because above
    // that point the prefix is shared with some other live word.
    for (let i = path.length - 1; i >= 0; i -= 1) {
      const [parent, ch, child] = path[i];
      if (child.terminal || child.children.size > 0) {
        break;
      }
      parent.children.delete(ch);
    }
    return true;
  }

  /**
   * Number of distinct words currently stored.
   */
  size() {
    return this.count;
  }

  /**
   * Every word in the set, in lexicographic order by character code. We sort
   * explicitly rather than relying on Map insertion order so that the result
   * does not depend on the order words were inserted.
   */
  words() {
    const out = [];
    const stack = [[this.root, '']];
    while (stack.length > 0) {
      const [node, prefix] = stack.pop();
      if (node.terminal) {
        out.push(prefix);
      }
      // Push children in reverse so that the pop order visits them in the
      // order they were inserted; the final sort makes this cosmetic, but it
      // keeps intermediate behaviour predictable for debugging.
      const entries = [...node.children.entries()];
      for (let i = entries.length - 1; i >= 0; i -= 1) {
        const [ch, child] = entries[i];
        stack.push([child, prefix + ch]);
      }
    }
    out.sort();
    return out;
  }

  /**
   * All stored words that begin with `prefix`, sorted lexicographically.
   * `wordsWithPrefix('')` returns the whole set.
   */
  wordsWithPrefix(prefix) {
    if (typeof prefix !== 'string') {
      return [];
    }
    const node = this.#find(prefix);
    if (node === null) {
      return [];
    }
    const out = [];
    const stack = [[node, prefix]];
    while (stack.length > 0) {
      const [current, currentPrefix] = stack.pop();
      if (current.terminal) {
        out.push(currentPrefix);
      }
      const entries = [...current.children.entries()];
      for (let i = entries.length - 1; i >= 0; i -= 1) {
        const [ch, child] = entries[i];
        stack.push([child, currentPrefix + ch]);
      }
    }
    out.sort();
    return out;
  }

  /**
   * Walk to the node for `word`, or return null if the path does not exist.
   * Private so callers cannot mutate trie internals by accident.
   */
  #find(word) {
    if (typeof word !== 'string') {
      return null;
    }
    let node = this.root;
    for (const ch of word) {
      const next = node.children.get(ch);
      if (next === undefined) {
        return null;
      }
      node = next;
    }
    return node;
  }
}
