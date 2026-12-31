// Gives each tab its part of the build file: enums, tags, examples, flows, attributes, errors and TLC.
// A branch may not have all of them yet, so a tab that fails does not stop the others.
function onFirstLoad(data) {
  // Swagger is drawn with the examples; without any, draw the APIs alone
  if (!Object.keys(data["x-examples"] || {}).length) loadSwaggerUIFile(jsyaml.dump(data));
  [
    [initSchema, "x-enum"],
    [initTag, "x-tags"],
    [loadExample, "x-examples"],
    [loadFlows, "x-flows"],
    [loadAttributes, "x-attributes"],
    [loadErrors, "x-errorcodes"],
    [loadTlc, "x-tlc"],
  ].forEach(([load, key]) => {
    try {
      load(data[key]);
    } catch (error) {
      console.log("Nothing to show for " + key, error);
    }
  });
}
