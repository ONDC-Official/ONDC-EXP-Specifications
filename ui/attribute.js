// Attributes tab: shows the attribute sets of the spec as a table.
var attributes;

// Dropdown change: clears the table and shows the first set of the chosen attribute group.
function updateAttribute() {
  var example_set = document.getElementById("attribute-dropdown");
  var selectedValue = example_set.value;
  document.querySelectorAll("#tableset .test").forEach((div) => div.remove());
  addAttributeSets(selectedValue);
}

// Dropdown change: clears the table and shows the chosen set of the attribute group.
function updateSetsAttribute() {
  var attributesDropDown = document.getElementById("attribute-dropdown");
  var example_set = document.getElementById("attribute-sets-dropdown");
  document.querySelectorAll("#tableset .test").forEach((div) => div.remove());
  var selectedValue = example_set.value;
  updateSets(attributesDropDown.value, selectedValue);
}

// Stores the attributes from the build file, fills the group dropdown and shows the first group.
function loadAttributes(data) {
  attributes = data;
  var attributesDropDown = document.getElementById("attribute-dropdown");
  attributesDropDown.innerHTML = "";

  Object.keys(attributes).forEach(function (key) {
    var option = document.createElement("option");
    option.text = key;
    attributesDropDown.add(option);
  });
  const indexKey = Object.keys(attributes);
  addAttributeSets(indexKey[0]);
}

// Shows the rows of one attribute set, limited to its required_attributes when it has them.
function updateSets(value, option) {
  const object = attributes[value]?.attribute_set;
  flattenObject(object[option],null,null,object[option]?.required_attributes);
}

// Fills the set dropdown for an attribute group and shows its first set.
function addAttributeSets(option) {
  const object = attributes[option]?.attribute_set;
  var setsDropDown = document.getElementById("attribute-sets-dropdown");
  setsDropDown.innerHTML = "";

  Object.keys(object).forEach(function (key) {
    var option = document.createElement("option");
    option.text = key;
    setsDropDown.add(option);
  });

  const firstKey = Object.keys(object)[0];
  const keyDetail = object[firstKey];
  flattenObject(keyDetail,null,null,keyDetail?.required_attributes);
}

// Walks an attribute set and adds one table row for each leaf that has a `required` field.
function flattenObject(obj, prefix = "", result = {},requiredAttr) {
  if ("required" in obj) {
    if(requiredAttr===undefined || requiredAttr.includes(prefix)){
    var table = document.getElementById("tableset");
    const newRow = document.createElement("tr");
    newRow.classList.add("test");
    newRow.style.overflowWrap = "anywhere";
    const cell1 = document.createElement("td");
    const cell2 = document.createElement("td");
    const cell3 = document.createElement("td");
    const cell4 = document.createElement("td");

    cell1.textContent = prefix;
    cell2.textContent = obj["required"];
    cell3.textContent = obj["usage"];
    cell4.textContent = obj["owner"];
    const cell5 = document.createElement("td");
    const cell6 = document.createElement("td");
    cell5.textContent = obj["type"];
    cell6.textContent = obj["description"];
    // Required, Owner and Type are short values: never wrap them
    [cell2, cell4, cell5].forEach((cell) => (cell.style.whiteSpace = "nowrap"));

    newRow.appendChild(cell1);
    newRow.appendChild(cell2);
    newRow.appendChild(cell3);
    newRow.appendChild(cell4);
    newRow.appendChild(cell5);
    newRow.appendChild(cell6);

    table.appendChild(newRow);
    }
    return;
  }
  for (const key in obj) {
    if (obj.hasOwnProperty(key) && key!=='required_attributes') {
      const newKey = prefix ? prefix + "." + key : key;
      if (Array.isArray(obj[key])) {
        result[newKey] = obj[key];
      } else if (typeof obj[key] === "object" && obj[key] !== null) {
        flattenObject(obj[key], newKey, result,requiredAttr);
      } else {
        result[newKey] = obj[key];
      }
    }
  }

  return result;
}