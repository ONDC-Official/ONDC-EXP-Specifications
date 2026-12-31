// Validations on the whole merged spec; app.js runs them before the build and stops at the first failure.
// Each entry: name (shown in output), skip (command line option to turn it off), want (printed on failure),
// run({ schema, schemaMap }) -> list of errors ([] = passed).
// schema: the resolved components of index.yaml. schemaMap: API name -> its request schema.

const config = require("./config");

const VALIDATIONS = [
  {
    name: "flows-schema",
    skip: config.skip.flows,
    want: "Every flow step example matches the schema of its API.",
    run: require("./flows-schema"),
  },
  {
    name: "examples-schema",
    skip: config.skip.examples,
    want: "Every published example matches the schema of its API.",
    run: require("./examples-schema"),
  },
  {
    name: "enum-keys",
    skip: config.skip.enums,
    want: "Every enum key exists in the schema and has the type the schema expects.",
    run: require("./enum-keys"),
  },
  {
    name: "tag-keys",
    skip: config.skip.tags,
    want: "Every tag key exists in the schema.",
    run: require("./tag-keys"),
  },
];

// Runs the validations not skipped in args; returns true if one failed.
async function runValidations({ schema, schemaMap, args = process.argv }) {
  for (const check of VALIDATIONS) {
    if (args.includes(check.skip)) continue;
    let errors;
    try {
      errors = await check.run({ schema: schema || {}, schemaMap });
    } catch (error) {
      errors = [error.message];
    }
    if (errors.length) {
      for (const error of errors) console.error(`[validations] ${check.name}: ${error}`);
      console.error(`[validations] ${check.name} failed. Want: ${check.want}`);
      return true;
    }
  }
  return false;
}

module.exports = { runValidations, VALIDATIONS };
