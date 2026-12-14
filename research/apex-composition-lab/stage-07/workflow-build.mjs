export function workflowBuild(source,edit){
  const assets='../../../apex-composition-lab/stage-07/';
  source=edit(source,"<link rel=\"stylesheet\" href=\""+assets+"foundation-editor.css?v=7.6\">",
    "<link rel=\"stylesheet\" href=\""+assets+"foundation-editor.css?v=7.6\">\n"+
    "<script src=\""+assets+"workflow.js?v=7.7\"></script>\n"+
    "<link rel=\"stylesheet\" href=\""+assets+"workflow.css?v=7.7\">");
  return edit(source,"histCommit();apexSessionSetup();apexWelcome();",
    "histCommit();apexSessionSetup();apexWelcome();\nwindow.ApexWorkflow.install($('wire19Open'));");
}
