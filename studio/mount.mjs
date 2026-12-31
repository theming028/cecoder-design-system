import fs from "node:fs";
import {configure} from './workspace-policy.mjs';
let [, , input, output, config] = process.argv;
if (!input || !output)
  throw Error("node studio/mount.mjs department.html output.html");
let shell = fs.readFileSync(new URL("space.html", import.meta.url), "utf8"),
  page = fs.readFileSync(input, "utf8");
if (shell.split('srcdoc=""').length !== 2 || !page.trim())
  throw Error("Invalid shell or page");
if(config){const mounted=configure(shell,page,JSON.parse(fs.readFileSync(config,'utf8')));shell=mounted.shell;page=mounted.html;}
fs.writeFileSync(
  output,
  shell.replace(
    'srcdoc=""',
    () =>
      `srcdoc="${page.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}"`,
  ),
  { flag: "wx" },
);
