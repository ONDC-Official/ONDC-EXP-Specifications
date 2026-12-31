// Shared Ajv setup for the validations that validate an example against an API schema.
const Ajv = require("ajv");
const addFormats = require("ajv-formats");

const ajv = new Ajv({
  allErrors: true,
  strict: "log",
});
ajv.addFormat("phone", "");
addFormats(ajv);
require("ajv-errors")(ajv);

// Validates data.value against a JSON schema; returns "" if it is valid, else the Ajv error text.
function validateSchema(schema, data) {
  const validate = ajv.compile(schema);
  return validate(data?.value) ? "" : ajv.errorsText(validate.errors);
}

module.exports = { validateSchema };
