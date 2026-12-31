// "examples-used": every example file is linked from an index, so it is published and validated.

const path = require("path");

module.exports = function run({ file, used }) {
  const parts = file.split(path.sep);
  if (!parts.includes("examples") || used) return [];
  return ["example file is not linked from any index, so it is not published or validated"];
};
