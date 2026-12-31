// "examples-schema": every published example matches the schema of its API.

const { validateSchema } = require("./schema");

module.exports = async function run({ schema, schemaMap }) {
  const errors = [];
  const exampleSets = schema.examples || {};
  for (const example of Object.keys(exampleSets)) {
    for (const api of Object.keys(schemaMap)) {
      const exampleList = exampleSets[example].example_set[api]?.examples;
      if (exampleSets[example].example_set[api] && !exampleList) {
        errors.push(`${example}/${api}: example not found`);
        continue;
      }
      if (exampleList === undefined) continue;
      for (const payload of Object.keys(exampleList)) {
        const failure = validateSchema(schemaMap[api], exampleList[payload]);
        if (failure) errors.push(`${example}/${api}: ${failure}`);
      }
    }
  }
  return errors;
};
