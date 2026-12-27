import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({ channel: "chrome" });
try {
  let p = await b.newPage({ viewport: { width: 1440, height: 960 } });
  p.setDefaultTimeout(3500);
  let errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message.slice(0, 140));
  });
  let url = new URL("index.html", import.meta.url).href;
  await p.goto(url);
  await p.locator("h1").waitFor();
  console.log(await p.title(), await p.locator(".hero").boundingBox());
  const rows = JSON.parse(
    fs.readFileSync(new URL("catalog.json", import.meta.url)),
  );
  let go = async (s) => {
    await p.evaluate((s) => (location.hash = s), s);
  };
  for (let r of rows) {
    await go("catalog/" + r.slug);
    let l = p.locator(`[data-demo="${r.slug}"]`);
    await l.waitFor();
    assert(
      await l
        .locator("div")
        .first()
        .evaluate((e) => e.childNodes.length > 0),
      r.slug,
    );
    if (r.slug === "modal") {
      await l.locator("button").click();
      await p.getByRole("dialog").waitFor();
      await p.keyboard.press("Escape");
    }
    if (r.slug === "switch") {
      await l.getByRole("switch").click();
      assert.equal(
        await l.getByRole("switch").getAttribute("aria-checked"),
        "true",
      );
    }
  }
  console.log("71 rendered");
  await go("transform");
  await p.getByText("实例对账", { exact: true }).click();
  console.log(await p.locator("main>p").last().innerText());
  await p.locator("#rendered input").first().fill("测试工序");
  await p.locator("#rendered [role=combobox]").click();
  await p.getByRole("option", { name: "设计部" }).click();
  await p.locator("#rendered button[type=submit]").click();
  console.log(
    await p
      .locator("#rendered")
      .evaluate((el) => [
        el.innerText,
        [...el.querySelectorAll(":invalid")].map((x) => [
          x.tagName,
          x.validationMessage,
        ]),
      ]),
  );
  await p.getByText("已通过本地校验", { exact: false }).waitFor();
  let d = p.waitForEvent("download");
  await p.getByText("导出 HTML 草稿").click();
  let tmp = fs.mkdtempSync((await import("node:os")).tmpdir() + "/cecoder-"),
    saved = tmp + "/draft.html";
  await (await d).saveAs(saved);
  await p.goto(pathToFileURL(saved).href);
  fs.unlinkSync(saved);
  fs.rmdirSync(tmp);
  await p.locator("#rendered").waitFor();
  await p.goto(url + "#space");
  await p.frameLocator("iframe").locator("#process-slot iframe").waitFor();
  console.log("smoke ok");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
