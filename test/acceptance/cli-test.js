import { vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

import { setupProject, teardownProject, runBin } from '../helpers/bin-tester.js';
import setupEnvVar from '../helpers/setup-env-var.js';

const ROOT = process.cwd();

vi.setConfig({ testTimeout: 10_000 });

describe('ember-template-lint executable', function () {
  setupEnvVar('FORCE_COLOR', '0');
  setupEnvVar('LC_ALL', 'en_US');

  let project;

  beforeEach(async function () {
    project = await setupProject();
    await project.chdir();
  });

  afterEach(function () {
    teardownProject();
  });

  describe('basic usage', function () {
    setupEnvVar('CI', null);
    setupEnvVar('GITHUB_ACTIONS', null);

    describe('without any parameters', function () {
      it('should emit help text', async function () {
        let result = await runBin();

        expect(result.exitCode).toEqual(1);
        expect(result.stderr).toMatchInlineSnapshot(`
          "ember-template-lint [options] [files..]

          Options:
            --config-path                       Define a custom config path (default: .tem
                                                plate-lintrc.js)                  [string]
            --config                            Define a custom configuration to be used
                                                - (e.g. '{ "rules": { "no-implicit-this":
                                                 "error" } }')                    [string]
            --quiet                             Ignore warnings and only show errors
                                                                                 [boolean]
            --rule                              Specify a rule and its severity to add tha
                                                t rule to loaded rules - (e.g. \`no-implici
                                                t-this:error\` or \`rule:["error", { "allow"
                                                : ["some-helper"] }]\`)            [string]
            --filename                          Used to indicate the filename to be assume
                                                d for contents from STDIN         [string]
            --fix                               Fix any errors that are reported as fixabl
                                                e               [boolean] [default: false]
            --format                            Specify format to be used in printing outp
                                                ut            [string] [default: "pretty"]
            --print-full-path                   Prints full file paths in error messages
                                                                                 [boolean]
            --output-file                       Specify file to write report to   [string]
            --verbose                           Output errors with source description
                                                                                 [boolean]
            --working-directory, --cwd          Path to a directory that should be conside
                                                red as the current working directory.
                                                                   [string] [default: "."]
            --no-config-path                    Does not use the local template-lintrc, wi
                                                ll use a blank template-lintrc instead
                                                                                 [boolean]
            --update-todo                       Update list of linting todos by transformi
                                                ng lint errors to todos
                                                                [boolean] [default: false]
            --include-todo                      Include todos in the results
                                                                [boolean] [default: false]
            --clean-todo                        Remove expired and invalid todo files
                                                                 [boolean] [default: true]
            --compact-todo                      Compacts the .lint-todo storage file, remo
                                                ving extraneous todos            [boolean]
            --todo-days-to-warn                 Number of days after its creation date tha
                                                t a todo transitions into a warning
                                                                                  [number]
            --todo-days-to-error                Number of days after its creation date tha
                                                t a todo transitions into an error[number]
            --ignore-pattern                    Specify custom ignore pattern (can be disa
                                                bled with --no-ignore-pattern)
                        [array] [default: ["**/dist/**","**/tmp/**","**/node_modules/**"]]
            --no-inline-config                  Prevent inline configuration comments from
                                                 changing config or rules        [boolean]
            --print-config                      Print the configuration for the given file
                                                                [boolean] [default: false]
            --max-warnings                      Number of warnings to trigger nonzero exit
                                                 code                             [number]
            --no-error-on-unmatched-pattern     Prevent errors when pattern is unmatched
                                                                                 [boolean]
            --report-unused-disable-directives  Report unused disable directives [boolean]
            --cache                             Only lint files that changed since the las
                                                t run, re-using cached results for the res
                                                t (ignored with --fix and stdin)
                                                                [boolean] [default: false]
            --cache-location                    Path of the cache file (default: .template
                                                lintcache in the working directory)
                                                                                  [string]
            --help                              Show help                        [boolean]
            --version                           Show version number              [boolean]"
        `);
      });
    });

    describe('with --help', function () {
      it('should emit help text', async function () {
        let result = await runBin('--help');

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot(`
          "ember-template-lint [options] [files..]

          Options:
            --config-path                       Define a custom config path (default: .tem
                                                plate-lintrc.js)                  [string]
            --config                            Define a custom configuration to be used
                                                - (e.g. '{ "rules": { "no-implicit-this":
                                                 "error" } }')                    [string]
            --quiet                             Ignore warnings and only show errors
                                                                                 [boolean]
            --rule                              Specify a rule and its severity to add tha
                                                t rule to loaded rules - (e.g. \`no-implici
                                                t-this:error\` or \`rule:["error", { "allow"
                                                : ["some-helper"] }]\`)            [string]
            --filename                          Used to indicate the filename to be assume
                                                d for contents from STDIN         [string]
            --fix                               Fix any errors that are reported as fixabl
                                                e               [boolean] [default: false]
            --format                            Specify format to be used in printing outp
                                                ut            [string] [default: "pretty"]
            --print-full-path                   Prints full file paths in error messages
                                                                                 [boolean]
            --output-file                       Specify file to write report to   [string]
            --verbose                           Output errors with source description
                                                                                 [boolean]
            --working-directory, --cwd          Path to a directory that should be conside
                                                red as the current working directory.
                                                                   [string] [default: "."]
            --no-config-path                    Does not use the local template-lintrc, wi
                                                ll use a blank template-lintrc instead
                                                                                 [boolean]
            --update-todo                       Update list of linting todos by transformi
                                                ng lint errors to todos
                                                                [boolean] [default: false]
            --include-todo                      Include todos in the results
                                                                [boolean] [default: false]
            --clean-todo                        Remove expired and invalid todo files
                                                                 [boolean] [default: true]
            --compact-todo                      Compacts the .lint-todo storage file, remo
                                                ving extraneous todos            [boolean]
            --todo-days-to-warn                 Number of days after its creation date tha
                                                t a todo transitions into a warning
                                                                                  [number]
            --todo-days-to-error                Number of days after its creation date tha
                                                t a todo transitions into an error[number]
            --ignore-pattern                    Specify custom ignore pattern (can be disa
                                                bled with --no-ignore-pattern)
                        [array] [default: ["**/dist/**","**/tmp/**","**/node_modules/**"]]
            --no-inline-config                  Prevent inline configuration comments from
                                                 changing config or rules        [boolean]
            --print-config                      Print the configuration for the given file
                                                                [boolean] [default: false]
            --max-warnings                      Number of warnings to trigger nonzero exit
                                                 code                             [number]
            --no-error-on-unmatched-pattern     Prevent errors when pattern is unmatched
                                                                                 [boolean]
            --report-unused-disable-directives  Report unused disable directives [boolean]
            --cache                             Only lint files that changed since the las
                                                t run, re-using cached results for the res
                                                t (ignored with --fix and stdin)
                                                                [boolean] [default: false]
            --cache-location                    Path of the cache file (default: .template
                                                lintcache in the working directory)
                                                                                  [string]
            --help                              Show help                        [boolean]
            --version                           Show version number              [boolean]"
        `);
      });
    });

    describe('with non-existent options', function () {
      it('should exit with failure with one-word option', async function () {
        const result = await runBin('--fake');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeFalsy();
        expect(result.stderr).toMatchInlineSnapshot(`"Unknown option: --fake"`);
      });

      it('should exit with failure with multi-word option name', async function () {
        const result = await runBin('--fake-option-name');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeFalsy();
        expect(result.stderr).toMatchInlineSnapshot(`"Unknown option: --fake-option-name"`);
      });

      it('should exit with failure with camelcase name', async function () {
        const result = await runBin('--fakeOptionName');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeFalsy();
        expect(result.stderr).toMatchInlineSnapshot(`"Unknown option: --fakeOptionName"`);
      });
    });
  });

  describe('reading files', function () {
    describe('given path to non-existing file', function () {
      it('should exit with error', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('app/templates/application-1.hbs');

        expect(result.exitCode).toEqual(1, 'exits with error');
        expect(result.stdout).toBeFalsy();
        expect(result.stderr).toEqual(
          'No files matching the pattern were found: "app/templates/application-1.hbs"'
        );
      });
    });

    describe('given --no-error-on-unmatched-pattern flag and a path to non-existing file', function () {
      it('should exit without an error', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin(
          '--no-error-on-unmatched-pattern',
          'app/templates/application-1.hbs'
        );

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 0 Total Files with TemplateLint

          "
        `);
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given --no-error-on-unmatched-pattern flag and a path to multiple files', function () {
      it('should exit without an error', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin(
          '--no-error-on-unmatched-pattern',
          'app/templates/application.hbs',
          'app/templates/application-1.hbs'
        );

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given path to single file with errors', function () {
      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('app/templates/application.hbs');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });

      it('when using custom working directory', async function () {
        await process.chdir(ROOT);

        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });

        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin(
          '--working-directory',
          project.baseDir,
          'app/templates/application.hbs',
          {
            // run from ember-template-lint's root (forces `--working-directory` to be used)
            cwd: ROOT,
          }
        );

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          app/templates/application.hbs
            1:4  error  Non-translated string used  no-bare-strings
            1:25  error  Non-translated string used  no-bare-strings

          ✖ 2 problems (2 errors, 0 warnings)"
        `);
        expect(result.stderr).toMatchInlineSnapshot('""');
      });
    });

    describe('given path to single file with custom extension with errors', function () {
      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.fizzle': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
            },
          },
        });

        let result = await runBin('app/templates/application.fizzle');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given wildcard path resolving to single file', function () {
      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('app/templates/*');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });

      it('when using custom working directory', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });

        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('--working-directory', project.baseDir, 'app/templates/*', {
          // run from ember-template-lint's root (forces `--working-directory` to be used)
          cwd: ROOT,
        });

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          app/templates/application.hbs
            1:4  error  Non-translated string used  no-bare-strings
            1:25  error  Non-translated string used  no-bare-strings

          ✖ 2 problems (2 errors, 0 warnings)"
        `);
        expect(result.stderr).toMatchInlineSnapshot('""');

        // SAME TEST, USING ALIAS AS OPTION NAME:

        result = await runBin('--cwd', project.baseDir, 'app/templates/*', {
          // run from ember-template-lint's root (forces `--working-directory` to be used)
          cwd: ROOT,
        });

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          app/templates/application.hbs
            1:4  error  Non-translated string used  no-bare-strings
            1:25  error  Non-translated string used  no-bare-strings

          ✖ 2 problems (2 errors, 0 warnings)"
        `);
        expect(result.stderr).toMatchInlineSnapshot('""');

        // SAME TEST, USING CAMELCASE VERSION OF OPTION NAME:

        result = await runBin('--workingDirectory', project.baseDir, 'app/templates/*', {
          // run from ember-template-lint's root (forces `--working-directory` to be used)
          cwd: ROOT,
        });

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          app/templates/application.hbs
            1:4  error  Non-translated string used  no-bare-strings
            1:25  error  Non-translated string used  no-bare-strings

          ✖ 2 problems (2 errors, 0 warnings)"
        `);
        expect(result.stderr).toMatchInlineSnapshot('""');
      });
    });

    describe('given wildcard path resolving to single file with compound extension', function () {
      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.example.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('app/templates/*');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given directory path', function () {
      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('app');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 2 Total Files with TemplateLint
          	.hbs: 2

          app/templates/application.hbs
            1:4  error  Non-translated string used  no-bare-strings
            1:25  error  Non-translated string used  no-bare-strings

          ✖ 2 problems (2 errors, 0 warnings)"
        `);
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given directory path containing file with compound extension', function () {
      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.example.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              'index.ts': '// not ignored',
              'index.d.ts': 'ignored',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('app');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 3 Total Files with TemplateLint
          	.example.hbs: 1
          	.ts: 1
          	.hbs: 1

          app/templates/application.example.hbs
            1:4  error  Non-translated string used  no-bare-strings
            1:25  error  Non-translated string used  no-bare-strings

          ✖ 2 problems (2 errors, 0 warnings)"
        `);
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given path to single file without errors', function () {
      it('should exit without error and any console output', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': false,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs':
                '<h2>Love for bare strings!!!</h2> <div>Bare strings are great!</div>',
            },
          },
        });

        let result = await runBin('app/templates/application.hbs');

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          "
        `);
        expect(result.stderr).toBeFalsy();
      });
    });
  });

  describe('multiplatform config resolve', function () {
    describe('given absolute config path and path to single file without errors', function () {
      it('should exit without error and any console output', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': false,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs':
                '<h2>Love for bare strings!!!</h2> <div>Bare strings are great!</div>',
            },
          },
        });

        let configPath = path.join(project.baseDir, '.template-lintrc.js');

        expect(path.isAbsolute(configPath)).toBeTruthy();
        expect(fs.existsSync(configPath)).toBeTruthy();

        let result = await runBin('app/templates/application.hbs', '--config-path', configPath);

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          "
        `);
        expect(result.stderr).toBeFalsy();
      });
    });
  });

  describe('reading from stdin', function () {
    describe('given no path', function () {
      setupEnvVar('CI', null);
      setupEnvVar('GITHUB_ACTIONS', null);

      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin({
          shell: false,
          input: fs.readFileSync(path.resolve('app/templates/application.hbs')),
        });

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeFalsy();
        expect(result.stderr).toMatchInlineSnapshot(`
          "ember-template-lint [options] [files..]

          Options:
            --config-path                       Define a custom config path (default: .tem
                                                plate-lintrc.js)                  [string]
            --config                            Define a custom configuration to be used
                                                - (e.g. '{ "rules": { "no-implicit-this":
                                                 "error" } }')                    [string]
            --quiet                             Ignore warnings and only show errors
                                                                                 [boolean]
            --rule                              Specify a rule and its severity to add tha
                                                t rule to loaded rules - (e.g. \`no-implici
                                                t-this:error\` or \`rule:["error", { "allow"
                                                : ["some-helper"] }]\`)            [string]
            --filename                          Used to indicate the filename to be assume
                                                d for contents from STDIN         [string]
            --fix                               Fix any errors that are reported as fixabl
                                                e               [boolean] [default: false]
            --format                            Specify format to be used in printing outp
                                                ut            [string] [default: "pretty"]
            --print-full-path                   Prints full file paths in error messages
                                                                                 [boolean]
            --output-file                       Specify file to write report to   [string]
            --verbose                           Output errors with source description
                                                                                 [boolean]
            --working-directory, --cwd          Path to a directory that should be conside
                                                red as the current working directory.
                                                                   [string] [default: "."]
            --no-config-path                    Does not use the local template-lintrc, wi
                                                ll use a blank template-lintrc instead
                                                                                 [boolean]
            --update-todo                       Update list of linting todos by transformi
                                                ng lint errors to todos
                                                                [boolean] [default: false]
            --include-todo                      Include todos in the results
                                                                [boolean] [default: false]
            --clean-todo                        Remove expired and invalid todo files
                                                                 [boolean] [default: true]
            --compact-todo                      Compacts the .lint-todo storage file, remo
                                                ving extraneous todos            [boolean]
            --todo-days-to-warn                 Number of days after its creation date tha
                                                t a todo transitions into a warning
                                                                                  [number]
            --todo-days-to-error                Number of days after its creation date tha
                                                t a todo transitions into an error[number]
            --ignore-pattern                    Specify custom ignore pattern (can be disa
                                                bled with --no-ignore-pattern)
                        [array] [default: ["**/dist/**","**/tmp/**","**/node_modules/**"]]
            --no-inline-config                  Prevent inline configuration comments from
                                                 changing config or rules        [boolean]
            --print-config                      Print the configuration for the given file
                                                                [boolean] [default: false]
            --max-warnings                      Number of warnings to trigger nonzero exit
                                                 code                             [number]
            --no-error-on-unmatched-pattern     Prevent errors when pattern is unmatched
                                                                                 [boolean]
            --report-unused-disable-directives  Report unused disable directives [boolean]
            --cache                             Only lint files that changed since the las
                                                t run, re-using cached results for the res
                                                t (ignored with --fix and stdin)
                                                                [boolean] [default: false]
            --cache-location                    Path of the cache file (default: .template
                                                lintcache in the working directory)
                                                                                  [string]
            --help                              Show help                        [boolean]
            --version                           Show version number              [boolean]"
        `);
      });
    });

    describe('given no path with --filename', function () {
      it('should print errors', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('--filename', 'app/templates/application.hbs', {
          shell: false,
          input: fs.readFileSync(path.resolve('app/templates/application.hbs')),
        });

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given - (stdin) path', function () {
      it('should print errors', async function () {
        // there is no such path on Windows OS
        if (process.platform === 'win32') {
          return;
        }

        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('-', '<', 'app/templates/application.hbs', {
          shell: true,
        });

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('given /dev/stdin path', function () {
      it('should print errors', async function () {
        // there is no such path on Windows OS
        if (process.platform === 'win32') {
          return;
        }

        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
              components: {
                'foo.hbs': '{{fooData}}',
              },
            },
          },
        });

        let result = await runBin('/dev/stdin', '<', 'app/templates/application.hbs', {
          shell: true,
        });

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toBeTruthy();
        expect(result.stderr).toBeFalsy();
      });
    });
  });

  describe('errors and warnings formatting', function () {
    it('should be able run a rule passed in (rule:warn)', async function () {
      await project.setConfig({
        rules: {
          'no-bare-strings': true,
          'no-html-comments': true,
        },
      });
      await project.write({
        app: {
          templates: {
            'application.hbs':
              '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
          },
        },
      });

      let result = await runBin('.', '--no-config-path', '--rule', 'no-html-comments:warn');

      expect(result.exitCode).toEqual(0);
      expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
        [
          "Linting 1 Total Files with TemplateLint",
          "	.hbs: 1",
          "",
          "app/templates/application.hbs",
          "  1:53  warning  HTML comment detected  no-html-comments",
          "",
          "✖ 1 problems (0 errors, 1 warnings)",
          "  0 errors and 1 warnings potentially fixable with the \`--fix\` option.",
        ]
      `);
      expect(result.stderr).toBeFalsy();
    });

    it('should be able run a rule passed in (rule:error)', async function () {
      await project.setConfig({
        rules: {
          'no-bare-strings': true,
          'no-html-comments': true,
        },
      });
      await project.write({
        app: {
          templates: {
            'application.hbs':
              '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
          },
        },
      });

      let result = await runBin('.', '--no-config-path', '--rule', 'no-html-comments:error');

      expect(result.exitCode).toEqual(1);
      expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
        [
          "Linting 1 Total Files with TemplateLint",
          "	.hbs: 1",
          "",
          "app/templates/application.hbs",
          "  1:53  error  HTML comment detected  no-html-comments",
          "",
          "✖ 1 problems (1 errors, 0 warnings)",
          "  1 errors and 0 warnings potentially fixable with the \`--fix\` option.",
        ]
      `);
      expect(result.stderr).toBeFalsy();
    });

    it('should be able run a rule passed in (rule:[warn, config])', async function () {
      await project.setConfig({
        rules: {
          'no-bare-strings': true,
          'no-html-comments': true,
        },
      });
      await project.write({
        app: {
          templates: {
            'application.hbs':
              '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
          },
        },
      });

      let result = await runBin(
        '.',
        '--no-config-path',
        '--rule',
        'no-html-comments:["warn", true]'
      );

      expect(result.exitCode).toEqual(0);
      expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
        [
          "Linting 1 Total Files with TemplateLint",
          "	.hbs: 1",
          "",
          "app/templates/application.hbs",
          "  1:53  warning  HTML comment detected  no-html-comments",
          "",
          "✖ 1 problems (0 errors, 1 warnings)",
          "  0 errors and 1 warnings potentially fixable with the \`--fix\` option.",
        ]
      `);
      expect(result.stderr).toBeFalsy();
    });

    it('should be able run a rule passed in (rule:[error, config])', async function () {
      await project.setConfig({
        rules: {
          'no-bare-strings': true,
          'no-html-comments': true,
        },
      });
      await project.write({
        app: {
          templates: {
            'application.hbs':
              '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
          },
        },
      });

      let result = await runBin(
        '.',
        '--no-config-path',
        '--rule',
        'no-html-comments:["error", true]'
      );

      expect(result.exitCode).toEqual(1);
      expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
        [
          "Linting 1 Total Files with TemplateLint",
          "	.hbs: 1",
          "",
          "app/templates/application.hbs",
          "  1:53  error  HTML comment detected  no-html-comments",
          "",
          "✖ 1 problems (1 errors, 0 warnings)",
          "  1 errors and 0 warnings potentially fixable with the \`--fix\` option.",
        ]
      `);
      expect(result.stderr).toBeFalsy();
    });

    describe('with/without --ignore-pattern', function () {
      it('should respect dirs ignored by default', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
            'no-html-comments': true,
          },
        });
        await project.write({
          app: {
            dist: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
            'other.hbs': '<div></div>',
          },
        });

        let result = await runBin('app/**/*');

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          "
        `);
        expect(result.stderr).toBeFalsy();
      });

      it('should allow to pass custom ignore pattern', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
            'no-html-comments': true,
          },
        });
        await project.write({
          app: {
            foo: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
            bar: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
            'other.hbs': '<div></div>',
          },
        });

        let result = await runBin(
          'app/**/*',
          '--ignore-pattern',
          '**/foo/**',
          '--ignore-pattern',
          '**/bar/**'
        );

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          "
        `);
        expect(result.stderr).toBeFalsy();
      });

      it('should fail when no files match because of ignore pattern', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
          },
        });
        await project.write({
          app: {
            foo: {
              'application.hbs': 'Bare strings are bad',
            },
          },
        });

        let result = await runBin('app/**/*', '--ignore-pattern', '**/foo/**');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toEqual('');
        expect(result.stderr).toEqual('No files matching the pattern were found: "app/**/*"');
      });

      it('should allow to disable dirs ignored by default', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': true,
            'no-html-comments': true,
          },
        });
        await project.write({
          app: {
            dist: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
            'other.gjs': 'export const SomeComponent = <template>Not so good</template>',
          },
        });

        let result = await runBin('app/**/*', '--no-ignore-pattern');

        expect(result.exitCode).toEqual(1);
        expect(result.stdout).toMatchInlineSnapshot(
          `
          "Linting 2 Total Files with TemplateLint
          	.gjs: 1
          	.hbs: 1

          app/other.gjs
            1:39  error  Non-translated string used  no-bare-strings

          app/dist/application.hbs
            1:4  error  Non-translated string used  no-bare-strings
            1:24  error  Non-translated string used  no-bare-strings
            1:53  error  HTML comment detected  no-html-comments

          ✖ 4 problems (4 errors, 0 warnings)
            1 errors and 0 warnings potentially fixable with the \`--fix\` option."
        `
        );
        expect(result.stderr).toBeFalsy();
      });
    });

    describe('with --config-path param', function () {
      describe('able to await run only limited subset of rules', function () {
        it('should skip disabled rules from subset', async function () {
          await project.write({
            'temp-templatelint-rc.js':
              'module.exports = { rules: { "no-shadowed-elements": false } };',
            'application.hbs': '{{#let "foo" as |div|}}<div>boo</div>{{/let}}',
          });
          let result = await runBin('.', '--config-path', 'temp-templatelint-rc.js');

          expect(result.exitCode).toEqual(0);
          expect(result.stdout).toMatchInlineSnapshot(`
            "Linting 2 Total Files with TemplateLint
            	.hbs: 1
            	.js: 1

            "
          `);
          expect(result.stderr).toBeFalsy();
        });

        it('should load only one rule and print error message', async function () {
          await project.write({
            'temp-templatelint-rc.js':
              'module.exports = { rules: { "no-shadowed-elements": true } };',
            'template.hbs': '{{#let "foo" as |div|}}<div>boo</div>{{/let}}',
          });
          let result = await runBin('.', '--config-path', 'temp-templatelint-rc.js');

          expect(result.exitCode).toEqual(1);
          expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
            [
              "Linting 2 Total Files with TemplateLint",
              "	.js: 1",
              "	.hbs: 1",
              "",
              "template.hbs",
              "  1:23  error  Ambiguous element used (\`div\`)  no-shadowed-elements",
              "",
              "✖ 1 problems (1 errors, 0 warnings)",
            ]
          `);
          expect(result.stderr).toBeFalsy();
        });
      });

      describe('given a working-directory with errors and a lintrc with rules', function () {
        it('should print properly formatted error messages', async function () {
          await project.setConfig({
            rules: {
              'no-bare-strings': false,
            },
          });
          await project.write({
            app: {
              templates: {
                'application.hbs':
                  '<h2>Love for bare strings!!!</h2> <div>Bare strings are great!</div>',
              },
            },
            'other-file.js': "module.exports = { rules: { 'no-bare-strings': true } };",
          });

          let result = await runBin(
            '--working-directory',
            project.baseDir,
            '--config-path',
            project.path('other-file.js'),
            '.',
            {
              // run from ember-template-lint's root (forces `--working-directory` to be used)
              cwd: ROOT,
            }
          );

          expect(result.exitCode).toEqual(1);
          expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
            [
              "Linting 2 Total Files with TemplateLint",
              "	.js: 1",
              "	.hbs: 1",
              "",
              "app/templates/application.hbs",
              "  1:4  error  Non-translated string used  no-bare-strings",
              "  1:39  error  Non-translated string used  no-bare-strings",
              "",
              "✖ 2 problems (2 errors, 0 warnings)",
            ]
          `);
          expect(result.stderr).toBeFalsy();
        });
      });

      describe('given a directory with errors and a lintrc with rules', function () {
        it('should print properly formatted error messages', async function () {
          await project.setConfig({
            rules: {
              'no-bare-strings': false,
            },
          });
          await project.write({
            app: {
              templates: {
                'application.hbs':
                  '<h2>Love for bare strings!!!</h2> <div>Bare strings are great!</div>',
              },
            },
            'other-file.js': "module.exports = { rules: { 'no-bare-strings': true } };",
          });

          let result = await runBin('.', '--config-path', project.path('other-file.js'));

          expect(result.exitCode).toEqual(1);
          expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
            [
              "Linting 2 Total Files with TemplateLint",
              "	.js: 1",
              "	.hbs: 1",
              "",
              "app/templates/application.hbs",
              "  1:4  error  Non-translated string used  no-bare-strings",
              "  1:39  error  Non-translated string used  no-bare-strings",
              "",
              "✖ 2 problems (2 errors, 0 warnings)",
            ]
          `);
          expect(result.stderr).toBeFalsy();
        });
      });

      describe('given a directory with errors but a lintrc without any rules', function () {
        it('should exit without error and any console output', async function () {
          await project.setConfig({
            rules: {
              'no-bare-strings': true,
            },
          });
          await project.write({
            app: {
              templates: {
                'application.hbs': '<h2>Here too!!</h2> <div>Bare strings are bad...</div>',
                components: {
                  'foo.hbs': '{{fooData}}',
                },
              },
            },
            'other-file.js': "module.exports = { rules: { 'no-bare-strings': false } };",
          });

          let result = await runBin('.', '--config-path', project.path('other-file.js'));

          expect(result.exitCode).toEqual(0);
          expect(result.stdout).toMatchInlineSnapshot(`
            "Linting 3 Total Files with TemplateLint
            	.js: 1
            	.hbs: 2

            "
          `);
          expect(result.stderr).toBeFalsy();
        });
      });
    });

    describe('with --max-warnings param', function () {
      it('should exit with error if warning count is greater than max-warnings', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': 'warn',
            'no-html-comments': 'warn',
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
          },
        });

        let result = await runBin('.', '--max-warnings=2');

        expect(result.exitCode).toEqual(1);
        expect(result.stderr).toBeFalsy();
      });

      it('should exit without error if warning count is less or equal to max-warnings', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': 'warn',
            'no-html-comments': 'warn',
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
          },
        });

        let result = await runBin('.', '--max-warnings=3');

        expect(result.exitCode).toEqual(0);
        expect(result.stderr).toBeFalsy();
        expect(result.stdout.split('\n')).toMatchInlineSnapshot(`
          [
            "Linting 1 Total Files with TemplateLint",
            "	.hbs: 1",
            "",
            "app/templates/application.hbs",
            "  1:4  warning  Non-translated string used  no-bare-strings",
            "  1:24  warning  Non-translated string used  no-bare-strings",
            "  1:53  warning  HTML comment detected  no-html-comments",
            "",
            "✖ 3 problems (0 errors, 3 warnings)",
            "  0 errors and 1 warnings potentially fixable with the \`--fix\` option.",
          ]
        `);
      });

      it('should exit with error if error count is greater than zero regardless of max-warnings', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': 'warn',
            'no-html-comments': 'error',
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
          },
        });

        let result = await runBin('.', '--max-warnings=1000');

        expect(result.exitCode).toEqual(1);
        expect(result.stderr).toMatchInlineSnapshot('""');
      });
    });

    describe('with --print-config option', function () {
      it('should error if more than one file passed to --print-config', async function () {
        await project.write({
          app: {
            templates: {
              components: {
                'foo.hbs': '{{fooData}}',
                'bar.hbs': '{{barData}}',
              },
            },
          },
        });

        let result = await runBin(
          'app/templates/components/foo.hbs',
          'app/templates/components/bar.hbs',
          '--print-config'
        );

        expect(result.exitCode).toEqual(1);
        expect(result.stderr).toMatchInlineSnapshot(
          `"The --print-config option must be used with exactly one file name."`
        );
      });

      it('should print config for file', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': 'warn',
            'no-html-comments': 'error',
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs':
                '<h2>Here too!!</h2><div>Bare strings are bad...</div><!-- bad html comment! -->',
            },
          },
        });

        let result = await runBin('app/templates/application.hbs', '--print-config');

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot(`
          "Linting 1 Total Files with TemplateLint
          	.hbs: 1

          {
            "rules": {
              "no-bare-strings": {
                "config": true,
                "severity": 1
              },
              "no-html-comments": {
                "config": true,
                "severity": 2
              }
            },
            "overrides": [],
            "ignore": [],
            "format": {},
            "reportUnusedDisableDirectives": false,
            "plugins": {},
            "loadedRules": {}
          }"
        `);
      });
    });

    describe('with --max-warnings and --quiet param', function () {
      it('should exit without error if warning count is more than max-warnings', async function () {
        await project.setConfig({
          rules: {
            'no-bare-strings': 'warn',
          },
        });
        await project.write({
          app: {
            templates: {
              'application.hbs': '<h2>Here too!!</h2><div>Bare strings are bad...</div>',
            },
          },
        });

        let result = await runBin('.', '--max-warnings=1', '--quiet');

        expect(result.exitCode).toEqual(0);
        expect(result.stdout).toMatchInlineSnapshot('""');
        expect(result.stderr).toMatchInlineSnapshot('""');
      });
    });
  });

  describe('autofixing files', function () {
    it('should write fixed file to fs', async function () {
      let config = { rules: { 'require-button-type': true } };
      await project.setConfig(config);
      await project.write({ 'require-button-type.hbs': '<button>Klikk</button>' });

      let result = await runBin('.', '--fix');

      expect(result.exitCode).toEqual(0);
      expect(result.stdout).toMatchInlineSnapshot(`
        "Linting 1 Total Files with TemplateLint
        	.hbs: 1

        "
      `);
      expect(result.stderr).toBeFalsy();

      let fileContents = fs.readFileSync(project.path('require-button-type.hbs'), {
        encoding: 'utf8',
      });

      expect(fileContents).toEqual('<button type="button">Klikk</button>');
    });

    it('should support writing a `.gts` file to fs', async function () {
      let config = { rules: { 'require-button-type': true } };
      await project.setConfig(config);
      await project.write({
        'require-button-type.gts': `/** Some docs here: Use this <button> like blah blah */ <template><button>Klikk</button></template>`,
      });

      let result = await runBin('./require-button-type.gts', '--fix');

      expect(result.stdout).toMatchInlineSnapshot(`
        "Linting 1 Total Files with TemplateLint
        	.gts: 1

        "
      `);
      expect(result.stderr).toBeFalsy();
      expect(result.exitCode).toEqual(0);

      let fileContents = fs.readFileSync(project.path('require-button-type.gts'), {
        encoding: 'utf8',
      });

      expect(fileContents).toEqual(
        `/** Some docs here: Use this <button> like blah blah */ <template><button type="button">Klikk</button></template>`
      );
    });
  });
});
