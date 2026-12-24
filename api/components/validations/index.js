// Runs the validations that need the whole spec with all links merged: flows, examples, enums and tags are
// checked against the API schemas. app.js calls runValidations before it builds.
// The file checks in tests/index.js run on each .yaml file; these run on the whole spec.
//
// Every validation is defined in VALIDATIONS below:
//   name    short id, shown in the output
//   skip    command line option that turns the check off (for example `node app.js skip-flows`)
//   want    what we want to be true, and why (printed when the check fails)
//   run     the rule, in <name>.js: run({ schema, schemaMap }) returns a list
//           of error messages ([] = passed)
//
// schema    the resolved components (flows, examples, enum, tags) from api/components/index.yaml
// schemaMap API name (for example "search") -> its request schema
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

// Runs the validations in order, leaving out the ones named in args. Stops at the first validation
// that fails and prints its errors. Returns true if a check failed, so the build must not run.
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
