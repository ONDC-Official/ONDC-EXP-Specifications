# Validations

Checks that need the whole spec with all links merged, so they run during `node app.js` after
`exp_yaml.yaml` is merged and before anything is built. They compare the components (flows,
examples, enums, tags) with the API schemas. The checks in `tests/` run first and look at one
file at a time.

If a validation fails, it prints `[validations] <name>: <error>`, the build stops and the exit
code is 1. The first failing validation stops the rest.

| Validation | What we want | Skip option |
|---|---|---|
| `flows-schema` | Every flow step example matches the schema of its API. | `skip-flows` |
| `examples-schema` | Every published example matches the schema of its API. | `skip-examples` |
| `enum-keys` | Every enum key exists in the schema and has the type the schema expects. | `skip-enums` |
| `tag-keys` | Every tag key exists in the schema. | `skip-tags` |

You do not have to use a skip option. Plain `node app.js` runs all four validations. A skip option turns one
validation off for that build only, for example `node app.js skip-flows skip-tags`.

## Folder layout

| File | What it does |
|---|---|
| `index.js` | Lists every validation (name, skip option, what we want) and runs them in order. `app.js` calls it. |
| `config.js` | The skip options. |
| `schema.js` | Shared Ajv setup and `validateSchema`, used by `flows-schema.js` and `examples-schema.js`. |
| `flows-schema.js` | `flows-schema`: checks the example of each flow step against the schema of its API. Steps for forms are left out. |
| `examples-schema.js` | `examples-schema`: checks each published example against the schema of its API, and reports an example set that has no examples. |
| `enum-keys.js` | `enum-keys`: checks that each enum key in the enum files is a field in the API schema and has the type the schema expects. |
| `tag-keys.js` | `tag-keys`: checks that each tag key in the tag files is a field in the API schema. |
| `README.md` | This file. |

Each rule file exports one `run({ schema, schemaMap })` function that returns a list of error
messages (`[]` means it passed).

More validations can be added later.
