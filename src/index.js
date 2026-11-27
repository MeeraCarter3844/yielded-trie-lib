// Public surface for yielded-trie-lib. Keeping re-exports in one place means
// consumers never have to reach into src/core.js directly, and we can move the
// implementation around without breaking the documented import path.
export { YieldedTrie } from './core.js';
