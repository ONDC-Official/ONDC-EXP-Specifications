// Swagger UI: renders an OpenAPI spec, given as YAML text or as a URL.


// Renders Swagger UI from OpenAPI YAML text.
function loadSwaggerUIFile(yamlFile) {
  const ui = SwaggerUIBundle({
    spec: jsyaml.load(yamlFile),
    dom_id: '#swagger-ui',
    presets: [
      SwaggerUIBundle.presets.apis,
      SwaggerUIStandalonePreset
    ],
    layout: "BaseLayout",
    deepLinking: true
  });
  window.ui = ui;
};

// Reads the URL typed in the Swagger box and renders it.
function loadSwaggerYaml() {
  var inputText = document.getElementById('swagger_url').value;
  var result = inputText.toLowerCase();
  loadSwaggerUI(result)
}

// Shows a text result in the output element.
function display(result) {
  document.getElementById('output').innerText = result;
}

// Renders Swagger UI from the URL of an OpenAPI file.
function loadSwaggerUI(url) {
  const ui = SwaggerUIBundle({
    url: url,
    dom_id: '#swagger-ui',
    presets: [
      SwaggerUIBundle.presets.apis,
      SwaggerUIStandalonePreset
    ],
    layout: "BaseLayout",
    deepLinking: true
  });
  window.ui = ui
};

