// Settings for the spec checks.

const path = require("path");

module.exports = {
  // Folder that is checked (api/components).
  root: path.resolve(__dirname, ".."),

  // Entry file; files reachable from it are "used".
  entry: "index.yaml",

  // Folders that are never scanned.
  skipDirs: ["node_modules"],

  // context.domain and context.core_version of every example.
  domain: "ONDC:EXP10",
  version: "1.2.5",
};
