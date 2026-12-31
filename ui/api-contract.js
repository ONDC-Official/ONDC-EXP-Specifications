// Loads the built spec (ui/build.js) of one branch of the repo from GitHub and fills the page.
// The branch comes from ?branch=<name> in the address; picking a version reloads the page with it.
const REPO = "ONDC-Official/ONDC-EXP-Specifications";

var build_spec;

function selectedBranch() {
  return new URLSearchParams(window.location.search).get("branch") || BRANCHES[0].name;
}

// Path of a file of a branch. "refs/heads/" keeps it to branches of this repo:
// without it, a commit id or pull request ref could load files that are not in the repo.
function branchPath(branch, path) {
  return "refs/heads/" + branch.split("/").map(encodeURIComponent).join("/") + "/" + path;
}

function rawUrl(branch, path) {
  return "https://raw.githubusercontent.com/" + REPO + "/" + branchPath(branch, path);
}

function fileUrl(branch, path) {
  return "https://github.com/" + REPO + "/blob/" + branch + "/" + path;
}

function showStatus(message) {
  const status = document.getElementById("load-status");
  status.textContent = message;
  status.hidden = !message;
}

function fillBranchDropdown(current) {
  const dropdown = document.getElementById("contract-dropdown");
  const branches = BRANCHES.slice();
  if (!branches.some((branch) => branch.name === current)) branches.push({ name: current, label: current });
  branches.forEach((branch) => dropdown.add(new Option(branch.label, branch.name, false, branch.name === current)));
}

// Dropdown change: reloads the page for the chosen branch, so nothing of the old one is left.
function updateContract() {
  const url = new URL(window.location.href);
  url.searchParams.set("branch", document.getElementById("contract-dropdown").value);
  url.hash = "";
  window.location.href = url.toString();
}

window.onload = async function () {
  const branch = selectedBranch();
  fillBranchDropdown(branch);
  showStatus("Loading " + branch + " ...");
  try {
    const response = await fetch(rawUrl(branch, "ui/build.js"));
    if (!response.ok) throw new Error("HTTP " + response.status);
    const text = await response.text();
    // build.js is `let build_spec = {...}`: read the JSON, do not run the file
    build_spec = JSON.parse(text.slice(text.indexOf("=") + 1).trim().replace(/;$/, ""));
  } catch (error) {
    console.log("Error loading " + branch, error);
    showStatus('Could not load branch "' + branch + '". Check that it is pushed and has ui/build.js.');
    return;
  }
  showStatus("");
  onFirstLoad(build_spec);
  loadDocs(branch, build_spec);
};
