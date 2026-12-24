# Spec checks

Checks that run on every `.yaml` file under `api/components` before the build.
If any check fails, they name the file and line, exit with code 1 and the build does not run,
so a broken file cannot reach `build.yaml`.

`app.js` runs them with `require("./tests")` before it builds. They can also run alone with `node tests`.

The checks that need the whole spec with all links merged (flows, examples, enums, tags against the API schemas) are in `../validations`.

## How to run

```
cd api/components
node tests      # checks only
node app.js     # checks, then the build
```

## What we check

| Check | What we want | What it checks | Files |
|---|---|---|---|
| `yaml-parse` | Every spec file loads, so the build can read it. | Each file parses with js-yaml. Syntax errors and duplicate keys fail. | All |
| `no-tabs` | Files load in every YAML parser, not only js-yaml. | No line has a tab character. Stricter parsers (for example PyYAML) reject tabs. | All |
| `duplicate-anchors` | Every `*alias` points to the data the author meant. | No `&anchor` is defined twice in one file. js-yaml silently keeps the last one. | All |
| `context-domain-version` | Every published example is an EXP 1.2.5 message. | Each example with a `context` has `context.domain` `ONDC:EXP10` and `context.core_version` `1.2.5`. | Used files only |

"Used files" are the files reachable from `index.yaml` through `$ref`. Old examples that no index points to are not checked for domain and version.

The domain `ONDC:EXP10` and the version `1.2.5` come from the draft contract and are TBD. They are set in `config.js`; change them there when they are final.

## Folder layout

```
tests/
├── index.js        defines every check (name, want, checks) and runs them
├── config.js       root folder, skipped folders, expected domain and version
├── checks/         the rule of each check (one run function per file)
└── README.md       this file
```

## Add a check

1. Add a file in `checks/` that exports one function, `run(ctx)`.
   It gets `{ file, text, lines, doc, parseError, used, config }` for one file and returns a list of error messages (`[]` means it passed).
2. Add an entry to the `CHECKS` list in `index.js` with its `name`, `want`, `checks` and `run`.
3. Add a row to the table above.

## Output

```
[spec-checks] no-tabs: exp_yaml.yaml: line 12: tab character
[spec-checks] no-tabs failed in 1 file(s). Want: Files load in every YAML parser, not only js-yaml.
[spec-checks] 1 of 15 files failed. Fix them before building.
```
