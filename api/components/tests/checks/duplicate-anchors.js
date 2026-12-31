// "duplicate-anchors": no &anchor is defined twice in one file (comments are ignored).

module.exports = function run({ lines }) {
  const errors = [];
  const firstLine = {};
  lines.forEach((line, i) => {
    const code = line.replace(/(^|\s)#.*$/, ""); // ignore comments
    // After a space, [, {, comma or line start, so "AT&T" is not an anchor, and neither is "&&".
    for (const match of code.matchAll(/(?:^|[\s[{,])&(?!&)([^\s,[\]{}]+)/g)) {
      const name = match[1];
      if (firstLine[name]) {
        errors.push(`line ${i + 1}: anchor &${name} already defined on line ${firstLine[name]}`);
      } else {
        firstLine[name] = i + 1;
      }
    }
  });
  return errors;
};
