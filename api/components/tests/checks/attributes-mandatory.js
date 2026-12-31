// "attributes-mandatory": every example sends the MANDATORY fields of its attribute rules.
// Rules that depend on the message ("Mandatory when/in/for/with/together ...") are skipped,
// except "Mandatory when <parent> is sent", which applies whenever the parent is present.

const CONDITIONAL = /Mandatory (when|in|together|for|with)\b/i;

// A single rule (leaf), not a group.
function isRule(node) {
  return node && typeof node === "object" && "required" in node && "owner" in node;
}

// MANDATORY with no condition, or only "when <parent> is sent".
function isAlwaysMandatory(rule, parent) {
  if (!rule || String(rule.required).toUpperCase() !== "MANDATORY") return false;
  const description = rule.description || "";
  if (parent && description.includes(`Mandatory when ${parent} is sent`)) return true;
  return !CONDITIONAL.test(description);
}

// a.b[0] -> b
function lastKey(path) {
  return path.replace(/\[\d+\]$/, "").split(".").pop();
}

// Mandatory tag groups and their codes.
function checkTags(tags, rules, path, errors) {
  const list = Array.isArray(tags) ? tags : [];
  for (const [code, rule] of Object.entries(rules || {})) {
    const group = list.find((tag) => tag?.code === code);
    if (!group) {
      if (isAlwaysMandatory(rule)) errors.push(`${path}.tags: mandatory tag group ${code} is missing`);
      continue;
    }
    for (const [item, itemRule] of Object.entries(rule.list || {})) {
      const found = (group.list || []).some((entry) => entry?.code === item);
      if (!found && isAlwaysMandatory(itemRule, code)) {
        errors.push(`${path}.tags[${code}]: mandatory code ${item} is missing`);
      }
    }
  }
}

// Walks the example and its rules together.
function compare(data, rules, path, errors) {
  if (Array.isArray(data)) {
    data.forEach((entry, index) => compare(entry, rules, `${path}[${index}]`, errors));
    return;
  }
  if (!data || typeof data !== "object" || !rules || typeof rules !== "object") return;

  for (const [key, rule] of Object.entries(rules)) {
    if (key === "_description") continue;
    if (key === "tags" && !isRule(rule)) {
      if (data.tags !== undefined) checkTags(data.tags, rule, path, errors);
      else if (Object.values(rule).some((group) => isAlwaysMandatory(group))) errors.push(`${path}: mandatory tags are missing`);
      continue;
    }
    if (isRule(rule)) {
      if (data[key] === undefined && isAlwaysMandatory(rule, lastKey(path))) errors.push(`${path}.${key}: mandatory field is missing`);
      continue;
    }
    // A group: an object or a list of objects
    if (data[key] !== undefined) compare(data[key], rule, `${path}.${key}`, errors);
    else if (isAlwaysMandatory(rule._description)) errors.push(`${path}.${key}: mandatory object is missing`);
  }
}

module.exports = function run({ spec }) {
  const errors = [];
  const exampleSets = spec.examples || {};
  const attributeSets = spec.attributes || {};
  for (const [setName, set] of Object.entries(exampleSets)) {
    const rules = attributeSets[setName]?.attribute_set;
    if (!rules) continue;
    for (const [api, group] of Object.entries(set.example_set || {})) {
      if (!rules[api]) continue;
      for (const example of group.examples || []) {
        compare(example.value, rules[api], `${setName}/${api}/${example.summary}`, errors);
      }
    }
  }
  return errors;
};
