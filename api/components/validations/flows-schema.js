// Rule for the "flows-schema" check (described in validations/index.js).
// Uses: schema.flows (the flows) and schemaMap (API name -> request schema).
// Returns: one error for each flow step whose example does not match its API schema, or [] if all do.
const { validateSchema } = require("./schema");

module.exports = async function run({ schema, schemaMap }) {
  const errors = [];
  for (const flowItem of schema.flows || []) {
    const { steps } = flowItem;
    if (!steps?.length) continue;
    for (const step of steps) {
      for (const api of Object.keys(schemaMap)) {
        // Not validating the flows for forms.
        if (step.api === api && step.api !== "form") {
          const failure = validateSchema(schemaMap[api], step.example);
          if (failure) errors.push(`${flowItem?.summary}/${api}: ${failure}`);
        }
      }
    }
  }
  return errors;
};
