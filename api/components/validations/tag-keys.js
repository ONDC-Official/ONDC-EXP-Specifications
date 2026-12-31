// "tag-keys": every tag key exists in the API schema.

// Throws if a tag key is not in the schema.
async function traverseTags(currentTagValue, schemaForTraversal, logObject) {
  for (const currentTagKey of Object.keys(currentTagValue)) {
    const currentTag = currentTagValue[currentTagKey];
    const schemaType = schemaForTraversal[currentTagKey];
    if (schemaType) {
      if (Array.isArray(currentTag)) {
        // Tag lists are not checked.
      } else {
        // For a list, use the schema of its items.
        const schema =
          schemaType.type === "object"
            ? schemaType?.properties
            : schemaType.items?.properties ||
              schemaType.items?.allOf[0]?.properties ||
              schemaType.allOf[0]?.properties;
        await traverseTags(currentTag, schema, logObject);
      }
    } else {
      throw Error(`[Tags], Key not found: ${currentTagKey} in ${logObject}`);
    }
  }
}

// Checks the tags (or attributes, if isAttribute) against the API schemas.
async function validateTags(tags, schema,isAttribute) {
  for (const tag of Object.keys(tags)) {
    const currentTag = tags[tag];
    const currentSchema = schema[tag]?.properties;

    // context and message
    for (const tagItem of Object.keys(currentTag)) {
      const currentTagValue = currentTag[tagItem];
      let schemaForTraversal;
            if (currentSchema[tagItem]?.type === "object") {
        schemaForTraversal = currentSchema[tagItem]?.properties;
      }//for validating attribute contexts
      else if(currentSchema[tagItem]?.allOf[0] && isAttribute){
        schemaForTraversal = currentSchema[tagItem]?.allOf[0]?.properties;
      }
      const logObject = `${isAttribute}/${tag}/${tagItem}/`;
      if(isAttribute) await traverseAttributes(currentTagValue, schemaForTraversal, logObject);
      else await traverseTags(currentTagValue, schemaForTraversal, logObject);
    }
  }
}

// Throws if an attribute key is not in the schema.
async function traverseAttributes(currentAttributeValue, schemaForTraversal, logObject) {
  for (const currentAttributeKey of Object.keys(currentAttributeValue)) {
    const currentAttr = currentAttributeValue[currentAttributeKey];
    const schemaType = schemaForTraversal[currentAttributeKey];
    if ('required' in currentAttr ) {
      continue ;
    }
    if (schemaType) {
      if (Array.isArray(currentAttr)) {
        // Lists are not checked.
      } else {
        // For a list, use the schema of its items.
        const schema =
          schemaType.type === "object"
            ? schemaType?.properties
            : schemaType.items?.properties ||
              schemaType.items?.allOf[0]?.properties ||
              schemaType.allOf[0]?.properties;
        await traverseAttributes(currentAttr, schema, logObject);
      }
    } else {
      throw Error(`[Attribute], Key not found: ${currentAttributeKey} in ${logObject}`);
    }
  }
}

async function run({ schema, schemaMap }) {
  try {
    await validateTags(schema.tags || {}, schemaMap);
    return [];
  } catch (error) {
    return [error.message];
  }
}

module.exports = run;
