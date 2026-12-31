// Shared Ajv setup.

const Ajv = require("ajv");
const addFormats = require("ajv-formats");

const ajv = new Ajv({
  allErrors: true,
  strict: "log",
});
ajv.addFormat("phone", "");
addFormats(ajv);
require("ajv-errors")(ajv);

// "" if data.value matches the schema, else the Ajv error text.
function validateSchema(schema, data) {
  const validate = ajv.compile(schema);
  return validate(data?.value) ? "" : ajv.errorsText(validate.errors);
}

module.exports = { validateSchema };
