// Page start-up: fills every tab from the build file.


// Gives each tab its part of the build file: enums, tags, examples, flows, attributes, errors and TLC.
function onFirstLoad(build_spec){
      let data = build_spec
      initSchema(data["x-enum"])
      initTag(data["x-tags"])
      loadExample(data["x-examples"])
      //addExample("on-demand")
      loadFlows(data["x-flows"])
      loadAttributes(data["x-attributes"])
      loadErrors(data["x-errorcodes"])
      loadTlc(data["x-tlc"])
}

window.onload = function(){
      onFirstLoad(build_spec)
} 