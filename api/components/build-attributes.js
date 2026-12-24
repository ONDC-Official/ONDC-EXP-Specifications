// Builds attributes/export/index.yaml from export.xlsx (run with: node app.js attributes).
// Each sheet of the workbook becomes one group of attributes.
const xlsx = require("node-xlsx").default;
const yaml = require("js-yaml");
const fs = require("fs");

// Reads every sheet of ./export.xlsx and writes the attributes of all sheets to one YAML file.
async function buildAttributes() {
  let attributes = {};
  // Read the workbook; each sheet gives { name, data: rows }.
  const workSheetsFromBuffer = xlsx.parse(`./export.xlsx`);
  for (let i = 0; i < workSheetsFromBuffer.length; i++) {
    const array = workSheetsFromBuffer[i];
    // Skip empty rows.
    const filterArray = array.data.filter((subArr) => subArr.length > 0);
    const response = formObject(filterArray);
    const addAttributeName = {
      [array?.name]: response,
    };
    attributes = { ...attributes, ...addAttributeName };
  }
  // Write the file only if at least one sheet gave attributes.
  if (Object.keys(attributes)?.length) {
    const attributesYaml = yaml.dump(attributes);
    fs.writeFileSync(`./attributes/export/index.yaml`, attributesYaml);
  }
}
// Turns the rows of one sheet into a nested object. The first row holds the column headings.
// The first column of each later row is a dotted path (order.id); the other columns become its values.
function formObject(attributes) {
  const result = {};
  let dataValue = {};
  attributes.slice(1).forEach((item) => {
    // Split the dotted path, e.g. order.id gives [order, id].
    const keys = item[0].split(".");
    let temp = result;
    const tempAtt = attributes[0].slice(1);
    const tempItem = item?.slice(1);
    keys.forEach((key, index) => {
      if (!temp[key]) {
        if (index === keys.length - 1) {
          // Last part of the path: store each column under its heading, with false for an empty cell.
          for (const [i, step] of tempAtt?.entries()) {
            dataValue[tempAtt[i]?.toLowerCase()] = tempItem[i] || false;
          }
          temp[key] = dataValue;
        } else {
          // Not the last part: create the level so the next part can go inside it.
          temp[key] = {};
        }
        dataValue = {};
      }
      temp = temp[key];
    });
  });
  return result;
}


module.exports = { buildAttributes }
