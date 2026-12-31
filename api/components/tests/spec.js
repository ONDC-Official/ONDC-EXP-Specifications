// Loads index.yaml with every $ref to another file replaced by that file's content,
// so the spec checks can compare examples, flows, attribute rules and error codes.

const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");

function resolve(node, dir) {
  if (Array.isArray(node)) return node.map((entry) => resolve(entry, dir));
  if (!node || typeof node !== "object") return node;
  if (typeof node.$ref === "string" && !node.$ref.startsWith("#")) return loadFile(path.resolve(dir, node.$ref));
  const out = {};
  for (const [key, value] of Object.entries(node)) out[key] = resolve(value, dir);
  return out;
}

function loadFile(file) {
  return resolve(yaml.load(fs.readFileSync(file, "utf8")), path.dirname(file));
}

module.exports = { loadSpec: loadFile };
