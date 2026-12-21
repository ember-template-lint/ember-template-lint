import ParseResultModule from 'ember-template-recast/lib/parse-result.js';

// CJS interop: Node gives us `module.exports`, bundlers may give the default.
const ParseResult = ParseResultModule.default ?? ParseResultModule;

/**
 * ember-template-recast's ParseResult wraps every node in a Proxy and stores a
 * deep JSON copy plus the source slice of each node, so that `print` can
 * reproduce untouched formatting after a fix. Linting never prints, so that
 * work (most of the parse cost) is wasted.
 *
 * This keeps recast's parse (same @glimmer/syntax codemod parse and the same
 * AST fix-ups) but skips the per-node wrapping. Use it only when the AST will
 * not be modified or printed; fix mode must keep using recast's `parse`.
 */
class LintParseResult extends ParseResult {
  wrapNode(_ancestor, node) {
    return node;
  }
}

export function parseForLint(template) {
  return new LintParseResult(template).ast;
}
