import { describe, it, expect, vi } from 'vitest';
import { parse, traverse } from 'ember-template-recast';
import { mergeVisitors } from '../../../lib/-private/merge-visitors.js';
import { parseForLint } from '../../../lib/-private/parse-for-lint.js';

function walk(template, entries, onError = vi.fn()) {
  traverse(parseForLint(template), mergeVisitors(entries, onError));
  return onError;
}

describe('mergeVisitors', () => {
  it('calls every visitor for each node, in visitor order', () => {
    const calls = [];
    walk('<div></div><span></span>', [
      { visitor: { ElementNode: (node) => calls.push(`a:${node.tag}`) } },
      { visitor: { ElementNode: { enter: (node) => calls.push(`b:${node.tag}`) } } },
    ]);

    expect(calls).toEqual(['a:div', 'b:div', 'a:span', 'b:span']);
  });

  it('supports enter and exit handlers', () => {
    const calls = [];
    walk('<div><span></span></div>', [
      {
        visitor: {
          ElementNode: {
            enter: (node) => calls.push(`enter:${node.tag}`),
            exit: (node) => calls.push(`exit:${node.tag}`),
          },
        },
      },
    ]);

    expect(calls).toEqual(['enter:div', 'enter:span', 'exit:span', 'exit:div']);
  });

  it('supports key handlers', () => {
    const calls = [];
    walk('<div><span></span></div>', [
      {
        visitor: {
          ElementNode: {
            keys: {
              children: {
                enter: (node) => calls.push(`children-enter:${node.tag}`),
                exit: (node) => calls.push(`children-exit:${node.tag}`),
              },
            },
          },
        },
      },
      {
        visitor: {
          ElementNode: { keys: { children: (node) => calls.push(`fn:${node.tag}`) } },
        },
      },
    ]);

    expect(calls).toEqual([
      'children-enter:div',
      'fn:div',
      'children-enter:span',
      'fn:span',
      'children-exit:span',
      'children-exit:div',
    ]);
  });

  it('stops calling a visitor after it throws, and keeps calling the others', () => {
    const error = new Error('boom');
    const broken = {
      visitor: {
        ElementNode: vi.fn(() => {
          throw error;
        }),
        TextNode: vi.fn(),
      },
    };
    const healthy = { visitor: { ElementNode: vi.fn(), TextNode: vi.fn() } };

    const onError = walk('<div>a</div><span>b</span>', [broken, healthy]);

    expect(broken.visitor.ElementNode).toHaveBeenCalledTimes(1);
    expect(broken.visitor.TextNode).not.toHaveBeenCalled();
    expect(healthy.visitor.ElementNode).toHaveBeenCalledTimes(2);
    expect(healthy.visitor.TextNode).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(broken, error);
  });

  it('ignores visitors without handlers for a node type', () => {
    const calls = [];
    walk('<div></div>', [
      { visitor: {} },
      { visitor: { ElementNode: undefined, TextNode: () => calls.push('text') } },
      { visitor: { ElementNode: () => calls.push('element') } },
    ]);

    expect(calls).toEqual(['element']);
  });
});

describe('parseForLint', () => {
  it('produces the same AST as the recast parse', () => {
    const template = [
      '<div class="a {{if @b "c"}}" ...attributes {{on "click" this.go}}>',
      '  {{#each @items as |item index|}}',
      '    <Foo @bar={{item}} @baz="{{index}}-x" />',
      '  {{else}}',
      '    {{! comment }}',
      '    {{yield (hash a=1)}}',
      '  {{/each}}',
      '</div>',
      '',
    ].join('\n');

    expect(JSON.parse(JSON.stringify(parseForLint(template)))).toEqual(
      JSON.parse(JSON.stringify(parse(template)))
    );
  });
});
