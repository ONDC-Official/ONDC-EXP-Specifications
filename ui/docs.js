// Docs and Change log tabs: show the .md files that the build file of the branch lists.
const DOC_FOLDERS = {
  docs: { path: "api/components/docs/", key: "x-featureui" },
  changelog: { path: "api/components/docs/changeLog/", key: "x-changeLog" },
};
var docsBranch;
var docFiles = {};

function loadDocs(branch, spec) {
  docsBranch = branch;
  Object.keys(DOC_FOLDERS).forEach((tab) => {
    const dropdown = document.getElementById(tab + "-dropdown");
    docFiles[tab] = spec[DOC_FOLDERS[tab].key]?.filenames || [];
    docFiles[tab].forEach((file) => dropdown.add(new Option(file.replace(/\.md$/, ""), file)));
    if (docFiles[tab].length) showDoc(tab, docFiles[tab][0]);
  });
}

async function showDoc(tab, file) {
  const content = document.getElementById(tab + "-content");
  const folder = DOC_FOLDERS[tab].path;
  document.getElementById(tab + "-dropdown").value = file;
  try {
    const response = await fetch(rawUrl(docsBranch, folder + file));
    if (!response.ok) throw new Error("HTTP " + response.status);
    // The file is cleaned before it is added to the page
    content.innerHTML = DOMPurify.sanitize(marked.parse(await response.text()));
    content.querySelectorAll("table").forEach((table) => table.classList.add("table"));
    fixLinks(content, tab, folder);
  } catch (error) {
    console.log("Error loading " + file, error);
    content.textContent = "Could not load " + file;
  }
}

// Links to another listed doc open in the tab; other relative links open the file on GitHub.
function fixLinks(content, tab, folder) {
  content.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href");
    if (href.startsWith("#") || /^[a-z]+:/i.test(href)) return;
    const name = href.split("#")[0];
    if (docFiles[tab].includes(name)) {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        showDoc(tab, name);
      });
    } else {
      const path = new URL(href, "https://repo/" + folder).pathname.slice(1);
      link.href = fileUrl(docsBranch, path);
      link.target = "_blank";
      link.rel = "noopener";
    }
  });
}
