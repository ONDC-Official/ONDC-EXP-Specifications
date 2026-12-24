// Settings shared by all spec checks (used by tests/index.js and the checks through ctx.config).
const path = require("path");

module.exports = {
  // Folder whose .yaml files are checked (api/components).
  root: path.resolve(__dirname, ".."),

  // Entry file of the spec. Files reachable from it through $ref are "used" files.
  entry: "index.yaml",

  // Folders that are never scanned.
  skipDirs: ["node_modules"],

  // context.domain and context.core_version every used example must have.
  // Both come from the draft contract and are TBD. Change them here when they are final.
  domain: "ONDC:EXP10",
  version: "1.2.5",
};
