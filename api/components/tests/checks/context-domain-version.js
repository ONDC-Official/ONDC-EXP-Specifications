// "context-domain-version": every used example has the domain and core version of config.js.

module.exports = function run({ doc, used, config }) {
  if (!used || !doc || !doc.context) return [];
  const errors = [];
  if (doc.context.domain !== config.domain) {
    errors.push(`context.domain is "${doc.context.domain}", expected "${config.domain}"`);
  }
  if (String(doc.context.core_version) !== config.version) {
    errors.push(`context.core_version is "${doc.context.core_version}", expected "${config.version}"`);
  }
  return errors;
};
