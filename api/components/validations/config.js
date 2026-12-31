// Command line options that turn a validation off.

module.exports = {
  // for example `node app.js skip-flows skip-tags`
  skip: {
    flows: "skip-flows",
    examples: "skip-examples",
    enums: "skip-enums",
    tags: "skip-tags",
  },
};
