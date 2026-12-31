// "error-codes": every error code used in an example or flow is in the error code list (error_codes/index.yaml), once.

// Codes in /catalog_status errors and in a callback error.
function codesOf(data) {
  const codes = [];
  for (const error of data?.errors || []) codes.push(error?.code);
  if (data?.error?.code !== undefined) codes.push(data.error.code);
  return codes.map(String);
}

module.exports = function run({ spec }) {
  const errors = [];
  const list = spec.error_codes?.code || [];
  const known = new Set();
  for (const entry of list) {
    const code = String(entry?.code);
    if (known.has(code)) errors.push(`error code ${code} is listed twice in the error code list (error_codes/index.yaml)`);
    known.add(code);
  }

  const check = (data, where) => {
    for (const code of codesOf(data)) {
      if (!known.has(code)) errors.push(`${where}: error code ${code} is not in the error code list (error_codes/index.yaml)`);
    }
  };
  for (const [setName, set] of Object.entries(spec.examples || {})) {
    for (const [api, group] of Object.entries(set.example_set || {})) {
      for (const example of group.examples || []) check(example.value, `${setName}/${api}/${example.summary}`);
    }
  }
  const flows = Array.isArray(spec.flows) ? spec.flows : Object.values(spec.flows || {});
  for (const flow of flows) {
    (flow.steps || []).forEach((step, index) => check(step.example?.value, `${flow.summary}, step ${index + 1}`));
  }
  return errors;
};
