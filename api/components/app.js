const fs = require("fs");
const yaml = require("js-yaml");
const path = require('path');

const $RefParser = require("json-schema-ref-parser");
const { execSync } = require("child_process");
const process = require("process");

// Spec checks on every file and on the merged components before anything is built (see tests/README.md); exits 1 on failure.
require("./tests");
// Validations that need the whole spec with all links merged (flows, examples, enums, tags); run before the build below.
const { runValidations } = require("./validations");

var base_yaml = "./exp_yaml.yaml";
var example_yaml = "./index.yaml";
var outputPath = "../build/build.yaml";
var uiPath = "../../ui/build.js";
const tempPath = `./temp.yaml`;
const { buildAttributes } = require('./build-attributes.js')
const { buildErrorCodes } = require('./build-error-code.js')
const { buildTlc } = require('./build-tlc.js');

const BUILD = {
  attributes: "attributes",
  error: "errorCode",
  tlc: "tlc",
  checkAttributes: "checkAttributes"
};

// Resolves every $ref in a YAML file and returns the full parsed spec.
async function baseYMLFile(file) {
  try {
    const schema = await $RefParser.dereference(file);
    return schema;
  } catch (error) {
    console.error("Error parsing schema:", error);
  }
}

// Main build: runs the validations, bundles the spec and writes build.yaml and ui/build.js.
async function getSwaggerYaml(outputPath) {
  try {
    const schema = await baseYMLFile(example_yaml);
    const baseYAML = await baseYMLFile(base_yaml);
    const { examples: exampleSets, tags, attributes } = schema || {};
    const { paths } = baseYAML;
    let hasTrueResult = false; // Flag variable
    let schemaMap = {};
    
    if (process.argv.includes(BUILD.attributes)) {
      await buildAttributes()
    }

    if (process.argv.includes(BUILD.error)) {
      await buildErrorCodes()
    }

    if (process.argv.includes(BUILD.tlc)) {
      await buildTlc()
    }

    for (const path in paths) {
      const pathSchema =
        paths[path]?.post?.requestBody?.content?.["application/json"]?.schema;
      schemaMap[path.substring(1)] = pathSchema;
    }

    // flows, examples, enums and tags are checked against the API schemas (see validations/index.js)
    hasTrueResult = await runValidations({ schema, schemaMap });

    if (process.argv.includes(BUILD.checkAttributes) && !hasTrueResult) {
        await checkAttributes(exampleSets, attributes)
    }

    const missingTags = findMissingTags(tags, exampleSets);
    console.log('Missing Tags:', JSON.stringify(missingTags, null, 2));

    if (hasTrueResult) return (process.exitCode = 1); // keep the old build.yaml and fail the build

    buildSwagger(base_yaml, tempPath);
    const spec_file = fs.readFileSync(tempPath);
    const spec = yaml.load(spec_file);
    addEnumTag(spec, schema);
    GenerateYaml(spec, outputPath);
    cleanup();
  } catch (error) {
    console.log("Error generating build file", error);
    process.exitCode = 1;
  }
}

// Builds a map of valid tag codes and their child codes for each API.
function buildHierarchicalTagMap(xTags) {
  const tagMapByEndpoint = {};

  for (const [endpoint, data] of Object.entries(xTags)) {
    const tagMap = {};

    const collectTags = (tagsArray = []) => {
      tagsArray.forEach(tag => {
        const parentCode = tag.code;
        if (!parentCode) return;

        tagMap[parentCode] = new Set();

        if (Array.isArray(tag.list)) {
          tag.list.forEach(item => {
            const childCode = item.code;
            if (childCode) {
              tagMap[parentCode].add(childCode);
            }
          });
        }
      });
    };

    const walk = (obj) => {
      if (Array.isArray(obj)) {
        obj.forEach(walk);
      } else if (obj && typeof obj === 'object') {
        for (const key in obj) {
          if (key === 'tags' && Array.isArray(obj[key])) {
            collectTags(obj[key]);
          } else {
            walk(obj[key]);
          }
        }
      }
    };

    walk(data.message);
    tagMapByEndpoint[endpoint] = tagMap;
  }

  return tagMapByEndpoint;
}

// Collects the tag codes and child codes an example message actually uses.
function collectUsedTagMap(message) {
  const usedTagMap = {};

  const recurse = (obj) => {
    if (Array.isArray(obj)) {
      obj.forEach(recurse);
    } else if (obj && typeof obj === 'object') {
      for (const key in obj) {
        if (key === 'tags' && Array.isArray(obj[key])) {
          obj[key].forEach(tag => {
            const parentCode = tag.code || (tag.descriptor && tag.descriptor.code);
            if (!parentCode) return;

            if (!usedTagMap[parentCode]) {
              usedTagMap[parentCode] = new Set();
            }

            if (Array.isArray(tag.list)) {
              tag.list.forEach(item => {
                const childCode = item.code || (item.descriptor && item.descriptor.code);
                if (childCode) {
                  usedTagMap[parentCode].add(childCode);
                }
              });
            }
          });
        } else {
          recurse(obj[key]);
        }
      }
    }
  };

  recurse(message);
  return usedTagMap;
}

// Reports tag codes used in examples that are not defined in the tags.
function findMissingTags(xTags, xExamples) {
  const validHierarchicalTags = buildHierarchicalTagMap(xTags);
  const report = {};

  for (const [exampleSetName, exampleSet] of Object.entries(xExamples)) {
    const exampleSetData = exampleSet.example_set;

    for (const [endpoint, endpointData] of Object.entries(exampleSetData)) {
      const validTagMap = validHierarchicalTags[endpoint] || {};
      const examples = endpointData.examples || [];

      for (const example of examples) {
        const usedTagMap = collectUsedTagMap(example.value?.message);
        const missing = {};

        for (const [parentCode, usedChildren] of Object.entries(usedTagMap)) {
          // If parent not in valid list
          if (!validTagMap[parentCode]) {
            missing[parentCode] = Array.from(usedChildren);
          } else {
            const validChildren = validTagMap[parentCode];
            const missingChildren = Array.from(usedChildren).filter(child => !validChildren.has(child));
            if (missingChildren.length > 0) {
              missing[parentCode] = missingChildren;
            }
          }
        }

        if (Object.keys(missing).length > 0) {
          if (!report[exampleSetName]) {
            report[exampleSetName] = {};
          }

          if (!report[exampleSetName][endpoint]) {
            report[exampleSetName][endpoint] = [];
          }

          report[exampleSetName][endpoint].push({
            exampleSummary: example.summary,
            missingTags: missing
          });
        }
      }
    }
  }

  return report;
}

// Compares each example with its attribute set; runs with the checkAttributes argument.
async function checkAttributes(exampleSets, attributes) {
    try {
      for (const exampleSet of Object.keys(exampleSets)) {
      
        if(attributes.hasOwnProperty(exampleSet)){
          const { example_set } = exampleSets[exampleSet] || {};
          const { attribute_set } = attributes[exampleSet] || {};
          for (const example_sets of Object.keys(example_set)) {
            const { examples } = example_set[example_sets] || []
            for (const example of examples) {
              //sending only matched examples=attribute set like search=search
              if(attribute_set[example_sets]){
                const currentAttribute = attribute_set[example_sets]
                await compareObjects(example?.value, currentAttribute, example_sets)
              }else{
                console.log(`attribute not found for ${example_sets}`)
              }
              
          }
          }
        }else{
          console.log(`example not found against attributes ${exampleSet}`)
        }
              
      }
    }
     catch(error){
      console.log(`Error checking attributes, ${error}`)
     } 
}

// Logs mandatory tags that an example is missing, checking nested lists too.
async function iterateTags( examplesTag, attributesTag, example_sets) {
  for (const tags in attributesTag) {
        if(attributesTag[tags]?.required?.toLowerCase() === "mandatory"){
          const foundItem = examplesTag.find(item => (item?.code || item?.descriptor?.code) === tags);
          if(!foundItem){
            console.log("Tag not found", tags, 'in', example_sets);
          }else{
            const {list} = foundItem;
            await iterateTags(list, attributesTag[tags]?.list, example_sets)
          }
        }
  } 
}

// Recursively compares an example with its attributes and logs keys not found.
async function compareObjects(examples, attributes, example_sets) {
  for (const key in examples) {
    if(key == "tags"){
      if (Array.isArray(examples[key])) {
        await iterateTags(examples[key], attributes[key], example_sets);
      }
    }else{
      if (
        typeof examples[key] === "object" &&
        typeof attributes[key] === "object"
      ) {
        if (!attributes[key]) {
          console.log(`null value found for, ${key} in  ${example_sets}`);
        } else if (Array.isArray(examples[key])) {
          for (let i = 0; i < examples[key]?.length; i++) {
            const exampleItem = examples[key][i];
            const attributeItem = attributes[key];
            //use if array has no keys like: category_ids
            if (typeof exampleItem === "string" && attributeItem) {
              //found
            } else {
              await compareObjects(exampleItem, attributeItem, example_sets);
            }
          }
        } else {
          await compareObjects(examples[key], attributes[key], example_sets);
        }
      } else if (!attributes.hasOwnProperty(key)) {
        console.log(`keys not found, ${key} in  ${example_sets}`);
      }
    }
  }
}
// Deletes the temporary temp.yaml file after the build.
function cleanup() {
  try {
    fs.unlinkSync(tempPath);
    console.log("Temporary file deleted");
  } catch (error) {
    console.error("Error deleting temporary file:", error);
  }
}

// Merges exp_yaml.yaml and the files it links to into one file with swagger-cli.
function buildSwagger(inPath, outPath) {
  try {
    const command = `swagger-cli bundle ${inPath} --outfile ${outPath} -t yaml`;
    execSync(command, { stdio: "inherit" });
  } catch (error) {
    console.error(
      "An error occurred while generating the Swagger bundle:",
      error
    );
    process.exit(1);
  }
}

// Adds the enum, tags, flows, examples and other x- sections to the spec.
function addEnumTag(base, layer) {
  base["x-enum"] = layer["enum"];
  base["x-tags"] = layer["tags"];
  base["x-flows"] = layer["flows"];
  base["x-examples"] = layer["examples"];
  base["x-attributes"] = layer["attributes"];
  base["x-errorcodes"] = layer["error_codes"];
  base["x-tlc"] = layer["tlc"];
  base["x-featureui"] = layer["feature-ui"]
  base["x-testcasesui"] = layer["testcases-ui"]
  base["x-changeLog"] = layer["changeLog"]
}

// Writes the final build.yaml and the ui/build.js file used by index.html.
function GenerateYaml(base, output_yaml) {
  const output = yaml.dump(base);
  fs.writeFileSync(output_yaml, output, "utf8");
  const baseData = base['x-examples'];
  for (const examplesKey of Object.keys(baseData)) {
    let {example_set:exampleSet} = baseData[examplesKey] || {}
    delete exampleSet.form;
  }
  const jsonDump = "let build_spec = " + JSON.stringify(base);
  fs.writeFileSync(uiPath, jsonDump, "utf8");
}

// Lists the .md files in the docs folder, creating the folder if missing.
function checkMDFiles(){
  const filePath = './docs';
if(!fs.existsSync(path.join(filePath)))fs.mkdirSync(filePath) //create docs folder if not exists
  const files = fs.readdirSync(filePath);
  const markdownFiles=files.filter((file)=>file.endsWith(".md"))
 return markdownFiles
}

// Reads the list of doc file names from docs/index.yaml.
function readfileWithYaml(){
    const yamlFilePath = path.join('./docs/', '', 'index.yaml');
    const yamlData = yaml.load(fs.readFileSync(yamlFilePath, 'utf8'));
    return yamlData.filenames;
}


// Throws if the .md files in docs differ from the list in docs/index.yaml.
function compareFiles () {
    const mdFiles = checkMDFiles();
    const yamlFiles = readfileWithYaml();
  
    // Check if the arrays are equal
    const isEqual = JSON.stringify(mdFiles) === JSON.stringify(yamlFiles);
  
    if (isEqual) {
    } else {
      throw new Error(`Files at docs/index.yaml doesn't exist`);
    }
  };

  // Writes the .md file names found in docs into docs/index.yaml.
  function writeFilenamesToYaml (filenames) {
    // Create an array of YAML links
    const yamlLinks = filenames.map(filename => `${filename}`);
    const yamlData = { filenames: yamlLinks };
    const yamlFilePath = path.join('./docs/', 'index.yaml');
    // Convert the data to YAML format and write it to the file
    const yamlString = yaml.dump(yamlData);
    fs.writeFileSync(yamlFilePath, yamlString, 'utf8');
  };
    

// Run the build: refresh the docs list, check it, then generate build.yaml and ui/build.js.
const markdownFiles = checkMDFiles();
writeFilenamesToYaml(markdownFiles);
compareFiles();
getSwaggerYaml(outputPath);
