import { createBinTester } from '@scalvert/bin-tester';
import { vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import Project from '../helpers/fake-project.js';
import setupEnvVar from '../helpers/setup-env-var.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

vi.setConfig({ testTimeout: 20_000 });

describe('--cache', function () {
  setupEnvVar('FORCE_COLOR', '0');
  setupEnvVar('LC_ALL', 'en_US');

  const { setupProject, teardownProject, runBin } = createBinTester({
    binPath: (project) =>
      path.join(project.baseDir, 'node_modules/ember-template-lint/bin/ember-template-lint.js'),
    createProject: async () => await Project.defaultSetup(),
  });

  let project;

  beforeEach(async function () {
    project = await setupProject();
    project.linkDependency('ember-template-lint', { target: path.join(__dirname, '../../') });
    await project.chdir();
  });

  afterEach(function () {
    teardownProject();
  });

  // written as plain files: the project is re-written between runs
  function writePlugin(version) {
    let pluginDir = project.path('node_modules/cache-test-plugin');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.writeFileSync(
      path.join(pluginDir, 'package.json'),
      JSON.stringify({ name: 'cache-test-plugin', type: 'module', main: 'index.js' })
    );
    fs.writeFileSync(
      path.join(pluginDir, 'index.js'),
      `
        import { Rule } from 'ember-template-lint';

        class NoFoo extends Rule {
          visitor() {
            return {
              TextNode(node) {
                if (node.chars.includes('foo')) {
                  this.log({ message: 'no foo (${version})', node });
                }
              },
            };
          }
        }

        export default { name: 'cache-test-plugin', rules: { 'no-foo': NoFoo } };`
    );
  }

  function templates(count) {
    let files = {};
    for (let i = 0; i < count; i++) {
      files[`t${i}.hbs`] = `<div>foo ${i}</div>\n`;
    }
    return files;
  }

  async function setup({ count = 3, rules = { 'no-foo': 'error' } } = {}) {
    writePlugin('v1');
    await project.setConfig({ plugins: ['cache-test-plugin'], rules });
    await project.write({ app: templates(count) });
  }

  async function lint(...args) {
    let result = await runBin('app', '--format=json', ...args, {
      env: { DEBUG: 'ember-template-lint' },
    });
    let cacheLine = result.stdout.match(/Cache: (\d+) hits, (\d+) misses/);
    let jsonStart = result.stdout.indexOf('{');
    let jsonEnd = result.stdout.lastIndexOf('}');
    return {
      exitCode: result.exitCode,
      stderr: result.stderr,
      output: jsonStart === -1 ? {} : JSON.parse(result.stdout.slice(jsonStart, jsonEnd + 1)),
      hits: cacheLine ? Number(cacheLine[1]) : undefined,
      misses: cacheLine ? Number(cacheLine[2]) : undefined,
    };
  }

  // a cached run must give exactly what a run without the cache gives
  async function expectSameAsUncached(cached) {
    let fresh = await lint();
    expect(cached.output).toEqual(fresh.output);
    expect(cached.exitCode).toEqual(fresh.exitCode);
  }

  it('re-uses results of unchanged files', async function () {
    await setup();

    let cold = await lint('--cache');
    expect(cold.misses).toEqual(3);
    expect(cold.hits).toEqual(0);
    expect(fs.existsSync(project.path('.templatelintcache'))).toBe(true);
    await expectSameAsUncached(cold);

    let warm = await lint('--cache');
    expect(warm.hits).toEqual(3);
    expect(warm.misses).toEqual(0);
    await expectSameAsUncached(warm);
  });

  it('re-lints a file whose content changed', async function () {
    await setup();
    await lint('--cache');

    fs.writeFileSync(project.path('app/t1.hbs'), '<div>foo and foo</div>\n');

    let result = await lint('--cache');
    expect(result.misses).toEqual(1);
    expect(result.hits).toEqual(2);
    await expectSameAsUncached(result);
  });

  it('works with worker threads', async function () {
    await setup({ count: 150 });

    let cold = await lint('--cache');
    expect(cold.misses).toEqual(150);
    await expectSameAsUncached(cold);

    fs.writeFileSync(project.path('app/t7.hbs'), '<div>changed</div>\n');

    let warm = await lint('--cache');
    expect(warm.misses).toEqual(1);
    expect(warm.hits).toEqual(149);
    await expectSameAsUncached(warm);
  });

  describe('invalidates every file when', function () {
    it('the config changes', async function () {
      await setup();
      await lint('--cache');

      await project.setConfig({
        plugins: ['cache-test-plugin'],
        rules: { 'no-foo': 'error', 'no-bare-strings': 'error' },
      });

      let result = await lint('--cache');
      expect(result.misses).toEqual(3);
      await expectSameAsUncached(result);
    });

    it('the code of a plugin changes', async function () {
      await setup();
      await lint('--cache');

      writePlugin('v2');
      await project.write();

      let result = await lint('--cache');
      expect(result.misses).toEqual(3);
      expect(JSON.stringify(result.output)).toContain('no foo (v2)');
      await expectSameAsUncached(result);
    });

    it('a CLI option that changes results is used', async function () {
      await setup();
      await lint('--cache');

      let withRule = await lint('--cache', '--rule', 'no-bare-strings:error');
      expect(withRule.misses).toEqual(3);
      let fresh = await lint('--rule', 'no-bare-strings:error');
      expect(withRule.output).toEqual(fresh.output);
    });
  });

  it('re-lints files when their .editorconfig settings change', async function () {
    await setup({ rules: { 'eol-last': 'editorconfig' } });
    await project.setEditorConfig('root = true\n[*]\ninsert_final_newline = true\n');
    await lint('--cache');

    await project.setEditorConfig('root = true\n[*]\ninsert_final_newline = false\n');

    let result = await lint('--cache');
    expect(result.misses).toEqual(3);
    expect(result.exitCode).toEqual(1);
    await expectSameAsUncached(result);
  });

  it('is not used with --fix', async function () {
    await setup();
    await lint('--cache');

    let result = await lint('--cache', '--fix');
    expect(result.hits).toBeUndefined();
  });

  it('starts over when the cache file is corrupt', async function () {
    await setup();
    fs.writeFileSync(project.path('.templatelintcache'), '{not json');

    let result = await lint('--cache');
    expect(result.misses).toEqual(3);
    expect(result.stderr).toEqual('');
    await expectSameAsUncached(result);
  });

  it('applies todos to cached results', async function () {
    await setup();
    await runBin('app', '--update-todo');

    await lint('--cache');
    let result = await lint('--cache');
    expect(result.hits).toEqual(3);
    expect(result.exitCode).toEqual(0);
    await expectSameAsUncached(result);

    let included = await lint('--cache', '--include-todo');
    expect(included.hits).toEqual(3);
    let freshIncluded = await lint('--include-todo');
    expect(included.output).toEqual(freshIncluded.output);
  });

  it('writes the cache file to --cache-location', async function () {
    await setup();

    await lint('--cache', '--cache-location', 'tmp/lint-cache.json');
    expect(fs.existsSync(project.path('.templatelintcache'))).toBe(false);

    let result = await lint('--cache', '--cache-location', 'tmp/lint-cache.json');
    expect(result.hits).toEqual(3);
  });
});
