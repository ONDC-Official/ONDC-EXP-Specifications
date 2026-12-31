// "enum-keys": every enum key exists in the API schema and has the type the schema expects.

// Throws if an enum code has another type than the schema.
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
    let type = schemaType;
    // For a list, the type of its items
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

// Throws if an enum key is not in the schema.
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

// Checks the enums of each API against its schema.
async function validateEnumsTags(exampleEnums, schemaMap) {
  for (const example of Object.keys(exampleEnums)) {
    const currentExample = exampleEnums[example];
    const currentSchema = schemaMap[example];

    // context, message and top-level lists (/catalog_status errors)
    for (const currentExamples of Object.keys(currentExample)) {
      const topLevel = currentSchema?.properties[currentExamples];
      const currentSchemaPos =
        topLevel?.properties ||
        topLevel?.allOf ||
        topLevel?.items?.properties ||
        topLevel?.items?.allOf;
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
