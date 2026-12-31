# Spec checks

Checks that run on the files under `api/components` before the build. The file checks look at
each `.yaml` file. The spec checks then look at `index.yaml` with every linked file merged (examples,
flows, attribute rules and error codes). If any check fails, they name the file or example, exit with
code 1 and the build does not run, so a broken file cannot reach `build.yaml`.

`app.js` runs them with `require("./tests")` before it builds. They can also run alone with `node tests`.

The checks that compare flows, examples, enums and tags with the API schemas are in `../validations`.

## How to run

```
cd api/components
node tests      # checks only
node app.js     # checks, validations, then the build
```

## What we check

### File checks

| Check | What we want | What it checks | Files |
|---|---|---|---|
| `yaml-parse` | Every spec file loads, so the build can read it. | Each file parses with js-yaml. Syntax errors and duplicate keys fail. | All |
| `no-tabs` | Files load in every YAML parser, not only js-yaml. | No line has a tab character. Stricter parsers (for example PyYAML) reject tabs. | All |
| `duplicate-anchors` | Every `*alias` points to the data the author meant. | No `&anchor` is defined twice in one file. js-yaml silently keeps the last one. | All |
| `context-domain-version` | Every published example is an EXP 1.2.5 message. | Each example with a `context` has `context.domain` `ONDC:EXP10` and `context.core_version` `1.2.5`. | Used files only |
| `examples-used` | Every example file is published and validated, so none can go out of date unnoticed. | Each file under an `examples` folder is reachable from `index.yaml` through `$ref`. | Example files |

### Spec checks

These run once, after every file check has passed.

| Check | What we want | What it checks |
|---|---|---|
| `attributes-mandatory` | Every published example sends every MANDATORY attribute of its API. | Each example is walked next to the attribute rules of its API. Fields without an attribute rule are not reported (`node app checkAttributes` lists them). |
| `flows-consistency` | The calls of each flow fit together. | The steps of each flow are read in order. The `/on_search` that answers a `/search` has its `message_id` and an incremental `/on_search` has a new one. Channels, items and categories exist in the `/search` and the catalogue sent before. `/catalog_status` comes after an `/on_search`, has a new `message_id` (it is not a callback) and its paths point to the catalogue. One transaction, country, buyer app and seller app, in time order. |
| `error-codes` | Every error code used in an example or flow is listed once in the error code list (error_codes/index.yaml). | The codes in `errors` and `error` of each example and flow step are in `error_codes/index.yaml`, and no code is listed twice. |

A MANDATORY attribute whose description starts a condition ("Mandatory when ...", "in ...", "for ...",
"together ...", "with ...") depends on the message, so `attributes-mandatory` does not check it. The
exception is "Mandatory when <parent> is sent": fields are checked only inside an object the example
sends, so that rule always applies.

"Used files" are the files reachable from `index.yaml` through `$ref`. An example file that no index points to fails `examples-used`.

The domain `ONDC:EXP10` and the version `1.2.5` are set in `config.js`; change them there if they change.

## Folder layout

```
tests/
├── index.js        defines every check (name, want, checks) and runs them
├── spec.js         loads index.yaml with every linked file merged, for the spec checks
├── config.js       root folder, skipped folders, expected domain and version
├── checks/         the rule of each check (one run function per file)
└── README.md       this file
```

## Add a check

1. Add a file in `checks/` that exports one function, `run(ctx)`, which returns a list of error messages (`[]` means it passed).
   - A file check gets `{ file, text, lines, doc, parseError, used, config }` for one file.
   - A spec check gets `{ spec, config }`, where `spec` is `index.yaml` with every linked file merged.
2. Add an entry to the `CHECKS` list (file check) or the `SPEC_CHECKS` list (spec check) in `index.js` with its `name`, `want`, `checks` and `run`.
3. Add a row to the matching table above.

## Output

```
[spec-checks] no-tabs: exp_yaml.yaml: line 12: tab character
[spec-checks] no-tabs failed in 1 file(s). Want: Files load in every YAML parser, not only js-yaml.
[spec-checks] 1 of 15 files failed. Fix them before building.

[spec-checks] error-codes: Export/catalog_status/catalog_status_request_partly_rejected: error code 99999 is not in the error code list (error_codes/index.yaml)
[spec-checks] error-codes failed. Want: Every error code used in an example or flow is listed once in the error code list (error_codes/index.yaml).
```
