// "yaml-parse": the file parses; reports the first line of the error.

module.exports = function run({ parseError }) {
  return parseError ? [parseError.message.split("\n")[0]] : [];
};
