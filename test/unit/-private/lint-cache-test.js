import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { LintCache, computeFingerprint } from '../../../lib/-private/lint-cache.js';

describe('LintCache', function () {
  let dir;
  let cachePath;

  beforeEach(function () {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-cache-test-'));
    cachePath = path.join(dir, 'nested', '.templatelintcache');
  });

  afterEach(function () {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const results = [{ rule: 'no-foo', message: 'no foo', line: 1, column: 0 }];

  it('returns stored results for the same source and editorconfig settings', function () {
    let cache = new LintCache(cachePath, 'fp');
    cache.set('a.hbs', 'foo', { indent_size: 2 }, results);
    cache.save();

    let reloaded = new LintCache(cachePath, 'fp');
    expect(reloaded.get('a.hbs', 'foo', { indent_size: 2 })).toEqual(results);
    expect(reloaded.hits).toEqual(1);
  });

  it('misses when the source or editorconfig settings differ', function () {
    let cache = new LintCache(cachePath, 'fp');
    cache.set('a.hbs', 'foo', { indent_size: 2 }, results);

    expect(cache.get('a.hbs', 'bar', { indent_size: 2 })).toBeUndefined();
    expect(cache.get('a.hbs', 'foo', { indent_size: 4 })).toBeUndefined();
    expect(cache.get('b.hbs', 'foo', { indent_size: 2 })).toBeUndefined();
    expect(cache.misses).toEqual(3);
  });

  it('ignores the order of editorconfig settings', function () {
    let cache = new LintCache(cachePath, 'fp');
    cache.set('a.hbs', 'foo', { indent_size: 2, insert_final_newline: true }, results);

    expect(cache.get('a.hbs', 'foo', { insert_final_newline: true, indent_size: 2 })).toEqual(
      results
    );
  });

  it('drops all entries when the fingerprint changes', function () {
    let cache = new LintCache(cachePath, 'fp1');
    cache.set('a.hbs', 'foo', {}, results);
    cache.save();

    let other = new LintCache(cachePath, 'fp2');
    expect(other.get('a.hbs', 'foo', {})).toBeUndefined();
  });

  it('does not share result objects with callers', function () {
    let cache = new LintCache(cachePath, 'fp');
    let stored = structuredClone(results);
    cache.set('a.hbs', 'foo', {}, stored);
    stored[0].message = 'changed after set';

    let first = cache.get('a.hbs', 'foo', {});
    first[0].message = 'changed after get';

    expect(cache.get('a.hbs', 'foo', {})).toEqual(results);
  });

  it('starts empty when the cache file is corrupt', function () {
    fs.mkdirSync(path.dirname(cachePath), { recursive: true });
    fs.writeFileSync(cachePath, '{not json');

    let cache = new LintCache(cachePath, 'fp');
    expect(cache.get('a.hbs', 'foo', {})).toBeUndefined();
  });

  it('leaves no temporary file behind after saving', function () {
    let cache = new LintCache(cachePath, 'fp');
    cache.set('a.hbs', 'foo', {}, results);
    cache.save();

    expect(fs.readdirSync(path.dirname(cachePath))).toEqual(['.templatelintcache']);
  });
});

describe('computeFingerprint', function () {
  let dir;
  let toolFile;

  beforeEach(function () {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-cache-fingerprint-'));
    toolFile = path.join(dir, 'tool.js');
    fs.writeFileSync(toolFile, 'v1');
  });

  afterEach(function () {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function fingerprint({ rules = {}, cliOptions = {} } = {}) {
    return computeFingerprint({
      config: { rules, overrides: [], loadedRules: {} },
      linterOptions: {},
      cliOptions,
      toolFiles: [toolFile],
    });
  }

  it('is stable for the same inputs', function () {
    expect(fingerprint({ rules: { 'no-foo': true } })).toEqual(
      fingerprint({ rules: { 'no-foo': true } })
    );
  });

  it('changes with rule options, including RegExps', function () {
    expect(fingerprint({ rules: { 'no-foo': { config: { allow: [/^a/] } } } })).not.toEqual(
      fingerprint({ rules: { 'no-foo': { config: { allow: [/^b/] } } } })
    );
  });

  it('changes with result-affecting CLI options only', function () {
    let base = fingerprint();
    expect(fingerprint({ cliOptions: { rule: 'no-foo:error' } })).not.toEqual(base);
    expect(fingerprint({ cliOptions: { format: 'json' } })).toEqual(base);
  });

  it('changes when the running ember-template-lint code changes', function () {
    let before = fingerprint();
    fs.writeFileSync(toolFile, 'v2');
    expect(fingerprint()).not.toEqual(before);
  });
});
