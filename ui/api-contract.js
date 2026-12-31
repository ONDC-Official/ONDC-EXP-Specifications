// Loads the built spec (ui/build.js) of the branch picked in the contract dropdown from GitHub.
// Returns the text after the first '=' (build.js is `build_spec = {...}`), or '' if there is none.
function getStringAfterEquals(inputString) {
  const index = inputString.indexOf("=");
  if (index !== -1) {
    return inputString.slice(index + 1).trim();
  } else {
    return "";
  }
}

// Fetches ui/build.js of a branch from GitHub and parses it into the global build_spec.
async function readBuildFile(branchName) {
  if (!branchName) return;
  const url = `https://api.github.com/repos/ONDC-Official/ONDC-EXP-Specifications/contents/ui/build.js?ref=${branchName}`;

  try {
    const response = await fetch(url);
    const formattedResponse = await response?.json();
    let splitedText = atob(formattedResponse?.content);
    build_spec = JSON.parse(getStringAfterEquals(splitedText));
    // onFirstLoad(build_spec);
  } catch (error) {
    console.log("Error fetching contract", error?.message || error);
    alert('Something went wrong, Please try again later')
  }
}

// Reads the selected branch from the contract dropdown and loads its build file.
function updateContract() {
  const selectedOption = document.getElementById("contract-dropdown")?.value;
  readBuildFile(selectedOption);
}

window.onload = function () {
  updateContract();
};
