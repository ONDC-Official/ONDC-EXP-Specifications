// Spec checks; app.js runs them first, `node tests` runs them alone.
// Exits 1 if a check fails, so a broken file cannot reach build.yaml.
// Each entry: name (shown in output), want (printed on failure), checks (what it tests),
// run(ctx) -> list of errors ([] = passed).
// CHECKS run on each file: ctx = { file, text, lines, doc, parseError, used, config }
// SPEC_CHECKS run once on index.yaml with all files merged: ctx = { spec, config }

const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const config = require("./config");
const { loadSpec } = require("./spec");

const CHECKS = [
  {
    name: "yaml-parse",
    want: "Every spec file loads, so the build can read it.",
    checks: "Each .yaml file parses with js-yaml. Syntax errors and duplicate keys fail.",
    run: require("./checks/yaml-parse"),
  },
  {
    name: "no-tabs",
    want: "Files load in every YAML parser, not only js-yaml.",
    checks: "No line has a tab character. js-yaml accepts some tabs, but stricter parsers (for example PyYAML) reject the file.",
    run: require("./checks/no-tabs"),
  },
  {
    name: "duplicate-anchors",
    want: "Every *alias points to the data the author meant.",
    checks: "No &anchor is defined twice in the same file. js-yaml silently keeps the last one, so an earlier *alias can get the wrong data.",
    run: require("./checks/duplicate-anchors"),
  },
  {
    name: "context-domain-version",
    want: "Every example the spec publishes is an EXP 1.2.5 message (domain and version are set in config.js).",
    checks: "Each used example (reachable from index.yaml through $ref) with a context has context.domain ONDC:EXP10 and context.core_version 1.2.5. Old examples that no index uses are not checked.",
    run: require("./checks/context-domain-version"),
  },
  {
    name: "examples-used",
    want: "Every example file is published and validated, so none can go out of date unnoticed.",
    checks: "Each .yaml file under an examples folder is reachable from index.yaml through $ref.",
    run: require("./checks/examples-used"),
  },
];

const SPEC_CHECKS = [
  {
    name: "attributes-mandatory",
    want: "Every published example sends every MANDATORY attribute of its API.",
    checks: "Each example is walked next to the attribute rules of its API. A MANDATORY field with no condition, or \"Mandatory when <parent> is sent\" inside a sent parent, must be present.",
    run: require("./checks/attributes-mandatory"),
  },
  {
    name: "flows-consistency",
    want: "The calls of each flow fit together.",
    checks: "The steps of each flow are read in order: message ids, channels, items, categories and /catalog_status paths must match the /search and the catalogue sent before.",
    run: require("./checks/flows-consistency"),
  },
  {
    name: "error-codes",
    want: "Every error code used in an example or flow is listed once in the error code list (error_codes/index.yaml).",
    checks: "The codes in errors and error of each example and flow step are in error_codes/index.yaml, and no code is listed twice.",
    run: require("./checks/error-codes"),
  },
];

// Every .yaml / .yml file under dir, except config.skipDirs.
function listYamlFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (config.skipDirs.includes(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) listYamlFiles(fullPath, files);
    else if (/\.ya?ml$/.test(entry.name)) files.push(fullPath);
  }
  return files;
}

// The files reachable from index.yaml through $ref to other files ("used" files).
function referencedFiles(file, seen = new Set()) {
  if (seen.has(file) || !fs.existsSync(file) || !/\.ya?ml$/.test(file)) return seen;
  seen.add(file);
  let doc;
  try {
    doc = yaml.load(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return seen; // reported by the yaml-parse check
  }
  (function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) {
        if (key === "$ref" && typeof value === "string" && !value.startsWith("#")) {
          referencedFiles(path.resolve(path.dirname(file), value.split("#")[0]), seen);
        } else {
          walk(value);
        }
      }
    }
  })(doc);
  return seen;
}

// Runs every check on every file, prints the errors and exits 1 if any failed.
function runChecks() {
  const used = referencedFiles(path.join(config.root, config.entry));
  const files = listYamlFiles(config.root);
  const failedByCheck = Object.fromEntries(CHECKS.map((check) => [check.name, 0]));
  let failedFiles = 0;

  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    let doc;
    let parseError;
    try {
      doc = yaml.load(text);
    } catch (error) {
      parseError = error;
    }
    const ctx = { file, text, lines: text.split("\n"), doc, parseError, used: used.has(file), config };

    let fileFailed = false;
    for (const check of CHECKS) {
      const errors = check.run(ctx);
      if (!errors.length) continue;
      fileFailed = true;
      failedByCheck[check.name] += 1;
      for (const error of errors) {
        console.error(`[spec-checks] ${check.name}: ${path.relative(config.root, file)}: ${error}`);
      }
    }
    if (fileFailed) failedFiles += 1;
  }

  if (failedFiles) {
    for (const check of CHECKS) {
      if (failedByCheck[check.name]) {
        console.error(`[spec-checks] ${check.name} failed in ${failedByCheck[check.name]} file(s). Want: ${check.want}`);
      }
    }
    console.error(`[spec-checks] ${failedFiles} of ${files.length} files failed. Fix them before building.`);
    process.exit(1);
  }
  console.log(`[spec-checks] ${files.length} files passed ${CHECKS.length} checks (${CHECKS.map((c) => c.name).join(", ")}).`);

  // The files are valid, so index.yaml can be merged for the spec checks.
  const spec = loadSpec(path.join(config.root, config.entry));
  let failed = false;
  for (const check of SPEC_CHECKS) {
    const errors = check.run({ spec, config });
    if (!errors.length) continue;
    failed = true;
    for (const error of errors) console.error(`[spec-checks] ${check.name}: ${error}`);
    console.error(`[spec-checks] ${check.name} failed. Want: ${check.want}`);
  }
  if (failed) process.exit(1);
  console.log(`[spec-checks] the merged spec passed ${SPEC_CHECKS.length} checks (${SPEC_CHECKS.map((c) => c.name).join(", ")}).`);
}

runChecks();
