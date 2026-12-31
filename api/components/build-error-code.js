// Builds error_codes/index.yaml from Error-codes.xlsx in the repo root (run with: node app.js errorCode).
const xlsx = require("node-xlsx").default;
const yaml = require("js-yaml");
const fs = require("fs");

// Reads the first sheet of ../../Error-codes.xlsx and writes its rows as the list of error codes.
// Columns: Event, Description, From, code. The first row (headings) and empty rows are skipped.
async function buildErrorCodes() {
  const workSheetsFromBuffer = xlsx.parse(`../../Error-codes.xlsx`);
  const outputObject = workSheetsFromBuffer[0]?.data.filter((item,index)=>item.length>0 && index!==0).map(([Event,Description,From,code]) => ({
    Event,
    Description,
    From,
    code
  }))
  const yamlString = yaml.dump({ code: outputObject });
  fs.writeFileSync(`./error_codes/index.yaml`, yamlString);
}


module.exports = { buildErrorCodes }
