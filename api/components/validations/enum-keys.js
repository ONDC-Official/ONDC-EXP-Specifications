// Rule for the "enum-keys" check (described in validations/index.js).
// Uses: schema.enum (the enums) and schemaMap (API name -> request schema).
// Returns: the error text if an enum key is not in the schema or has the wrong type, or [] if all match.

// Checks that the enum codes in an example have the type the schema expects.
async function matchKeyType(
  currentAttrib,
  currentExamplePos,
  currentSchemaPos,
  logObject
) {
  const exampleArray = currentExamplePos[currentAttrib];
  const schemaType = currentSchemaPos[currentAttrib]?.type;
  const allOfType = currentSchemaPos[currentAttrib]?.allOf?.[0]?.type;
  const itemType = currentSchemaPos[currentAttrib]?.items?.allOf?.[0]?.type || currentSchemaPos[currentAttrib]?.items?.type;

  for (let i = 0; i < exampleArray?.length; i++) {
    const checkEnum = exampleArray[i];
    //works for string
    let type = schemaType;
    //if type is array
    if (schemaType === "array") {
      type = itemType;
    } else if (currentSchemaPos[currentAttrib]?.allOf) {
      type = allOfType;
    }
    if (typeof checkEnum?.code != type) {
      throw Error(`Enum type not matched: ${currentAttrib} in ${logObject}`);
    }
  }
}

// Walks an example object and throws if a key is missing from the schema.
async function checkObjectKeys(currentExamplePos, currentSchemaPos, logObject) {
  for (const currentAttrib of Object.keys(currentExamplePos)) {
    const currentExample = currentExamplePos[currentAttrib];
    const currentSchema = currentSchemaPos[currentAttrib];
    if (currentSchema) {
      if (Array.isArray(currentExample)) {
        await matchKeyType(
          currentAttrib,
          currentExamplePos,
          currentSchemaPos,
          logObject
        );
      } else {
        let schema;
        if (currentSchema.type === "object") {
          schema = currentSchema.properties;
        } else if (currentSchema.type === "array") {
          schema =
            currentSchema.items?.properties || currentSchema.items?.allOf;
        } else {
          schema = currentSchema.allOf;
        }
        await checkObjectKeys(currentExample, schema, logObject);
      }
    } else {
      if (Array.isArray(currentSchemaPos)) {
        await checkObjectKeys(
          currentExamplePos,
          currentSchemaPos[0]?.properties || currentSchemaPos[0],
          logObject
        );
      } else {
        throw new Error(`Key not found: ${currentAttrib} in ${logObject}`);
      }
    }
  }
}

// Checks that enum keys match the context and message fields in the schema.
async function validateEnumsTags(exampleEnums, schemaMap) {
  for (const example of Object.keys(exampleEnums)) {
    const currentExample = exampleEnums[example];
    const currentSchema = schemaMap[example];

    //context & message loop
    for (const currentExamples of Object.keys(currentExample)) {
      const currentSchemaPos =
        currentSchema?.properties[currentExamples]?.properties ||
        currentSchema?.properties[currentExamples]?.allOf;
      const currentExamplePos = currentExample[currentExamples];
      const logObject = `${example}/${currentExamples}`;
      await checkObjectKeys(currentExamplePos, currentSchemaPos, logObject);
    }
  }
}

module.exports = async function run({ schema, schemaMap }) {
  try {
    await validateEnumsTags(schema.enum || {}, schemaMap);
    return [];
  } catch (error) {
    return [error.message];
  }
};
