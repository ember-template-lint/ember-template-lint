// Results cache for `--cache`: re-use the lint results of files that have not
// changed since the last run.
//
// A file's cached results are re-used only when ALL of these are unchanged:
// - the file's content (sha1) and path
// - the .editorconfig settings that apply to the file (rules can read them)
// - the "fingerprint" of the run, which covers:
//   - the cache format and the ember-template-lint code that is running
//   - the resolved config (rules, rule options, overrides, format) and the raw
//     text of the config file (covers `ignore` patterns and anything the
//     processed config loses)
//   - the code of every plugin package loaded by the config
//   - CLI options that change results (--config, --config-path, --rule,
//     --no-inline-config, --report-unused-disable-directives, ...)
// If the fingerprint changes, the whole cache is discarded.
//
// Not covered: dependencies of plugins (anything under a plugin's
// node_modules) and files a config file imports itself. Delete the cache file
// (or run without --cache) after changing those.
//
// Results are stored before todo processing, so todo state is always applied
// fresh on top of cached results.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { findUpSync } from 'find-up';

const CACHE_FORMAT_VERSION = 1;
export const DEFAULT_CACHE_LOCATION = '.templatelintcache';

const CODE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.json']);
const SKIPPED_DIRECTORIES = new Set(['node_modules', '.git']);

// CLI options that can change lint results
const RESULT_AFFECTING_OPTIONS = [
  'config',
  'configPath',
  'noConfigPath',
  'rule',
  'noInlineConfig',
  'inlineConfig',
  'reportUnusedDisableDirectives',
  'checkHbsTemplateLiterals',
];

function sha1(content) {
  return crypto.createHash('sha1').update(content).digest('hex');
}

// JSON.stringify loses RegExps and functions (e.g. `allow: [/^foo/]`), which
// would make two different configs look the same
function stableReplacer(_key, value) {
  if (value instanceof RegExp) {
    return `RegExp(${value.toString()})`;
  }
  if (typeof value === 'function') {
    return `Function(${value.toString()})`;
  }
  return value;
}

function hashFiles(filePaths) {
  let hash = crypto.createHash('sha1');
  for (const filePath of filePaths) {
    hash.update(filePath);
    hash.update('\0');
    try {
      hash.update(fs.readFileSync(filePath));
    } catch {
      hash.update('<missing>');
    }
    hash.update('\0');
  }
  return hash.digest('hex');
}

function listCodeFiles(directory, files = []) {
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRECTORIES.has(entry.name)) {
        listCodeFiles(fullPath, files);
      }
    } else if (CODE_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }
  return files;
}

// Hash every code file in the package each plugin was loaded from, so editing
// a local plugin (e.g. a workspace package) invalidates the cache.
function hashPlugins(pluginPaths = []) {
  const packageDirs = new Set();
  for (const pluginPath of pluginPaths) {
    let realPath = pluginPath;
    try {
      realPath = fs.realpathSync(pluginPath);
    } catch {
      // keep the unresolved path
    }
    const packageJSON = findUpSync('package.json', { cwd: path.dirname(realPath) });
    packageDirs.add(packageJSON ? path.dirname(packageJSON) : path.dirname(realPath));
  }

  const files = [...packageDirs].sort().flatMap((dir) => listCodeFiles(dir).sort());
  return hashFiles(files);
}

/**
 * @param {object} args
 * @param {object} args.config the processed project config (linter.config)
 * @param {object} args.linterOptions the options object the Linter loaded its config with
 * @param {object} args.cliOptions parsed CLI options
 * @param {string[]} args.toolFiles files of the running ember-template-lint build
 */
export function computeFingerprint({ config, linterOptions, cliOptions, toolFiles }) {
  const parts = {
    format: CACHE_FORMAT_VERSION,
    node: process.versions.node,
    tool: hashFiles(toolFiles),
    configFile: linterOptions.resolvedConfigPath
      ? hashFiles([linterOptions.resolvedConfigPath])
      : null,
    config: sha1(
      JSON.stringify(
        {
          rules: config.rules,
          overrides: config.overrides,
          format: config.format,
          reportUnusedDisableDirectives: config.reportUnusedDisableDirectives,
          loadedRules: Object.keys(config.loadedRules ?? {}).sort(),
        },
        stableReplacer
      )
    ),
    plugins: hashPlugins(linterOptions.resolvedPluginPaths),
    options: RESULT_AFFECTING_OPTIONS.map((name) => [name, cliOptions[name]]),
  };

  return sha1(JSON.stringify(parts));
}

export class LintCache {
  /**
   * @param {string} cachePath absolute path of the cache file
   * @param {string} fingerprint from computeFingerprint
   */
  constructor(cachePath, fingerprint) {
    this.cachePath = cachePath;
    this.fingerprint = fingerprint;
    this.entries = {};
    this.hits = 0;
    this.misses = 0;
    this._dirty = false;
    this._load();
  }

  _load() {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(this.cachePath, 'utf8'));
    } catch {
      return; // missing or corrupt: start empty
    }
    if (data?.fingerprint === this.fingerprint && data.entries) {
      this.entries = data.entries;
    } else {
      // config, plugins, options or ember-template-lint changed
      this._dirty = true;
    }
  }

  static _entryKey(source, editorConfig) {
    // sort keys: the same settings must give the same key whatever their order
    const settings = Object.entries(editorConfig ?? {}).sort(([a], [b]) => (a < b ? -1 : 1));
    return sha1(`${sha1(source)}\0${JSON.stringify(settings)}`);
  }

  /**
   * @returns {object[] | undefined} cached results, or undefined on a miss
   */
  get(filePath, source, editorConfig) {
    const entry = this.entries[filePath];
    if (entry && entry.key === LintCache._entryKey(source, editorConfig)) {
      this.hits++;
      // fresh copies: callers (todo processing) may mutate results
      return structuredClone(entry.results);
    }
    this.misses++;
    return undefined;
  }

  set(filePath, source, editorConfig, results) {
    this.entries[filePath] = {
      key: LintCache._entryKey(source, editorConfig),
      // results are mutated later by todo processing, so store a copy
      results: structuredClone(results),
    };
    this._dirty = true;
  }

  save() {
    if (!this._dirty) {
      return;
    }
    const data = JSON.stringify({ fingerprint: this.fingerprint, entries: this.entries });
    // write then rename, so a crashed or parallel run never leaves a half-written file
    const tmpPath = `${this.cachePath}.${process.pid}.tmp`;
    fs.mkdirSync(path.dirname(this.cachePath), { recursive: true });
    fs.writeFileSync(tmpPath, data);
    fs.renameSync(tmpPath, this.cachePath);
    this._dirty = false;
  }
}
