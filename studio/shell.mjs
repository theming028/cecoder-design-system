import { chromium } from "playwright-core";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome" }),
  page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
await page.route(/^https?:/, (r) => r.abort());
await page.goto(pathToFileURL(process.argv[2]) + "#space");
await page.locator(".ws-exec").waitFor();
await page.evaluate(() =>
  Promise.all(
    document
      .getAnimations()
      .filter((a) => a.effect.getTiming().iterations === 1)
      .map((a) => a.finished.catch(() => {})),
  ),
);
const measure = () =>
  page.evaluate(() =>
    [".rail", ".sidebar", ".ws-exec", ".ws-chat"].map((s) => {
      let { x, y, width, height } = document
        .querySelector(s)
        .getBoundingClientRect();
      return [x, y, width, height];
    }),
  );
const before = await measure();
const body = await page.evaluate(() => {
  let root = document.documentElement.cloneNode(true);
  root
    .querySelectorAll(
      "script,body>:not(.stage,svg),.main>:not(#viewWs,svg),.sb-home,.ws-exec-hint,link:not([rel=icon])",
    )
    .forEach((n) => n.remove());
  root.querySelector("title").textContent = "CECoder · 工序执行模板";
  let slot = root.querySelector(".ws-exec");
  slot.id = "process-slot";
  slot.innerHTML =
    '<iframe title="工序执行区域" sandbox="allow-scripts allow-forms" style="display:block;width:100%;height:100%;border:none" srcdoc=""></iframe>';
  return "<!doctype html>" + root.outerHTML;
});
const js = `<script>const tabs=[...document.querySelectorAll('.ws-tab')];tabs.forEach((t,i)=>t.onclick=()=>{tabs.forEach(x=>x.classList.toggle('is-active',x===t));document.querySelector('.ws-tabs').classList.toggle('is-b',!!i)});const handle=document.querySelector('#wsChatResizer'),right=document.querySelector('.ws-chat');handle.onpointerdown=e=>{let x=e.clientX,w=right.offsetWidth;handle.setPointerCapture(e.pointerId);handle.onpointermove=f=>right.style.flex='0 0 '+Math.min(480,Math.max(400,w+x-f.clientX))+'px';handle.onlostpointercapture=()=>handle.onpointermove=null};document.querySelectorAll('.sidebar button,.rail button').forEach(n=>n.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('cecoder:navigate',{detail:n.title||n.innerText}))));</script>`;
const out = new URL("space.html", import.meta.url);
fs.writeFileSync(out, body.replace("</body>", js + "</body>"));
await page.goto(out.href);
await page.locator("#process-slot iframe").waitFor();
const after = await measure();
console.log(before, after);
if (JSON.stringify(before) !== JSON.stringify(after))
  throw Error("shell geometry changed");
await browser.close();
