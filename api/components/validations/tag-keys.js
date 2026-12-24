// Rule for the "tag-keys" check (described in validations/index.js).
// Uses: schema.tags (the tags) and schemaMap (API name -> request schema).
// Returns: the error text if a tag key is not in the schema, or [] if all match.

// Walks a tags object and throws if a key is not in the schema.
async function traverseTags(currentTagValue, schemaForTraversal, logObject) {
  for (const currentTagKey of Object.keys(currentTagValue)) {
    const currentTag = currentTagValue[currentTagKey];
    const schemaType = schemaForTraversal[currentTagKey];
    if (schemaType) {
      if (Array.isArray(currentTag)) {
        //write logic for matching tag values
      } else {
        //read from items if type is array.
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

// Checks the tags (or attributes, if isAttribute is set) against the API schemas.
async function validateTags(tags, schema,isAttribute) {
  for (const tag of Object.keys(tags)) {
    const currentTag = tags[tag];
    const currentSchema = schema[tag]?.properties;

    //context & message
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

// Walks an attributes object and throws if a key is not in the schema.
async function traverseAttributes(currentAttributeValue, schemaForTraversal, logObject) {
  for (const currentAttributeKey of Object.keys(currentAttributeValue)) {
    const currentAttr = currentAttributeValue[currentAttributeKey];
    const schemaType = schemaForTraversal[currentAttributeKey];
        //&& 'type' in currentAttr && 'owner' in currentAttr && 'usage' in currentAttr && 'description' in currentAttr
    if ('required' in currentAttr ) {
      continue ;
    }
    if (schemaType) {
      if (Array.isArray(currentAttr)) {
        //write logic for matching attribute values
      } else {
        //read from items if type is array.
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
