// "no-tabs": no line has a tab character.

module.exports = function run({ lines }) {
  const errors = [];
  lines.forEach((line, i) => {
    if (line.includes("\t")) errors.push(`line ${i + 1}: tab character`);
  });
  return errors;
};
