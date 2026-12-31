// "flows-schema": every flow step example matches the schema of its API.

const { validateSchema } = require("./schema");

module.exports = async function run({ schema, schemaMap }) {
  const errors = [];
  for (const flowItem of schema.flows || []) {
    const { steps } = flowItem;
    if (!steps?.length) continue;
    for (const step of steps) {
      for (const api of Object.keys(schemaMap)) {
        // Form steps are not validated.
        if (step.api === api && step.api !== "form") {
          const failure = validateSchema(schemaMap[api], step.example);
          if (failure) errors.push(`${flowItem?.summary}/${api}: ${failure}`);
        }
      }
    }
  }
  return errors;
};
