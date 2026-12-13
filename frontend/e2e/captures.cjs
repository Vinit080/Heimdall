// Run after the two screenshot-enabled Playwright suites. Only demo fixtures are published.
const { chromium } = require("@playwright/test");
const fs = require("node:fs");
const folder = "../docs/design/";
const png = (path) =>
  "data:image/png;base64," + fs.readFileSync(path + ".png").toString("base64");
async function prepare() {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  try {
    if (process.argv.includes("--previews")) {
      fs.mkdirSync("public/previews", { recursive: true });
      for (const key of [
        "events",
        "endpoints",
        "intelligence",
        "attack-matrix",
        "analyst",
        "deception",
        "playbooks",
        "overview",
        "alert",
        "incident",
        "lab",
      ]) {
        const source = folder + "screens/";
        if (["overview", "alert", "incident", "lab"].includes(key))
          fs.copyFileSync(
            source + key + ".png",
            "../docs/assets/" + key + ".png",
          );
        await page.setContent('<img src="' + png(source + key) + '">');
        const raw = await page.evaluate(async () => {
          const i = document.images[0];
          await i.decode();
          const c = document.createElement("canvas");
          c.width = i.naturalWidth;
          c.height = i.naturalHeight;
          c.getContext("2d").drawImage(i, 0, 0);
          return c.toDataURL("image/webp", 0.94).split(",")[1];
        });
        fs.writeFileSync(
          "public/previews/" + key + ".webp",
          Buffer.from(raw, "base64"),
        );
      }
    } else {
      for (const [key, w, h] of [
        ["home", 931, 487],
        ["overview", 699, 487],
        ["platform", 535, 349],
        ["team", 535, 349],
        ["architecture", 537, 349],
      ]) {
        await page.setViewportSize({ width: w, height: h * 2 + 6 });
        await page.setContent(
          "<style>body{margin:0;background:#444}img{display:block;width:100%;height:" +
            h +
            'px;object-fit:cover;object-position:top left;margin-bottom:6px}</style><img src="' +
            png(folder + "reference/" + key) +
            '"><img src="' +
            png(
              folder +
                "screens/" +
                key +
                (key === "overview" ? "-reference" : "-1440"),
            ) +
            '">',
        );
        await page.evaluate(() =>
          Promise.all([...document.images].map((i) => i.decode())),
        );
        await page.screenshot({ path: folder + "comparison/" + key + ".png" });
      }
    }
  } finally {
    await browser.close();
  }
}
prepare().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
