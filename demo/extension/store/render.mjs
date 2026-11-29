import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const dir = path.dirname(fileURLToPath(import.meta.url));
const demo = path.resolve(dir, "../..");
const dist = path.join(demo, "dist-extension");
const out = path.join(dir, "images");
const favicon = fs.readFileSync(path.join(demo, "public/favicon.svg"), "utf8");

const GOLD = "#D9AE4F";
const DARK_BG = "#121017";
const DARK_PAPER = "#1A1822";
const DARK_TEXT = "#EDEAE2";

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
};

const pages = new Map();

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (pages.has(url)) {
    res.writeHead(200, { "content-type": "text/html" });
    res.end(pages.get(url));
    return;
  }
  const file = [path.join(dist, url), path.join(demo, url)].find(
    candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile(),
  );
  if (!file) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: "chrome" });

const popupShot = async ({ mode, from, to, text, spelling = "orthographic", act }) => {
  const context = await browser.newContext({
    viewport: { width: 400, height: 600 },
    deviceScaleFactor: 2,
    colorScheme: mode,
    reducedMotion: "reduce",
  });
  await context.addInitScript(
    state => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      for (const [key, value] of Object.entries(state)) localStorage.setItem(key, value);
    },
    { "color-mode": mode, "lang-from": from, "lang-to": to, "source-text": text, spelling },
  );
  const page = await context.newPage();
  await page.goto(`${origin}/index.html`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.activeElement?.blur?.());
  if (act) await act(page);
  await page.waitForTimeout(600);
  const shot = await page.screenshot({ type: "png" });
  await context.close();
  return `data:image/png;base64,${shot.toString("base64")}`;
};

const FONTS = `
  @font-face {
    font-family: "Bricolage Grotesque";
    font-weight: 200 800;
    src: url("/node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2") format("woff2");
  }
  ${[400, 500, 600]
    .map(
      weight => `@font-face {
    font-family: "IBM Plex Sans";
    font-weight: ${weight};
    src: url("/node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${weight}-normal.woff2") format("woff2");
  }`,
    )
    .join("\n")}
`;

const STYLE = `
  ${FONTS}
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; }
  body {
    font-family: "IBM Plex Sans", system-ui, sans-serif;
    color: ${DARK_TEXT};
    background:
      radial-gradient(circle at 85% 15%, rgba(217, 174, 79, 0.22), transparent 45%),
      radial-gradient(circle at 10% 95%, rgba(62, 131, 119, 0.25), transparent 45%),
      ${DARK_BG};
    -webkit-font-smoothing: antialiased;
  }
  .display { font-family: "Bricolage Grotesque", system-ui, sans-serif; letter-spacing: -0.02em; }
  .gold { color: ${GOLD}; }
  .brand { display: flex; align-items: center; gap: 12px; font-weight: 600; }
  .brand svg { display: block; }
  .popup {
    display: block;
    border-radius: 18px;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.08);
  }
  .glyphs span { position: absolute; font-weight: 600; color: rgba(237, 234, 226, 0.07); }
`;

const icon = size => favicon.replace("<svg ", `<svg width="${size}" height="${size}" `);

const GLYPHS = ["字", "シ", "한", "अ", "অ", "ت", "ש", "ა", "Ա", "Ω", "Ж", "ก"];

const glyphs = (count, size, width, height) =>
  `<div class="glyphs">${Array.from({ length: count }, (_, index) => {
    const x = (index * 0.618 * width + 37 * index) % width;
    const y = ((index * 0.382 + 0.11) * height + 53 * index) % height;
    const rotation = ((index * 7) % 17) - 8;
    return `<span style="left:${x}px;top:${y}px;font-size:${size}px;transform:rotate(${rotation}deg)">${
      GLYPHS[index % GLYPHS.length]
    }</span>`;
  }).join("")}</div>`;

const render = async (fileName, width, height, body, { transparent = false } = {}) => {
  const url = `/${fileName}.html`;
  pages.set(url, `<!doctype html><meta charset="utf-8"><style>${STYLE}</style>${body}`);
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(origin + url);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const shot = await page.screenshot({ type: "png", omitBackground: transparent });
  await page.close();
  const image = sharp(shot);
  await (transparent ? image : image.flatten({ background: DARK_BG }).removeAlpha())
    .png()
    .toFile(path.join(out, fileName));
};

const screenshot = (fileName, { title, text, visual }) =>
  render(
    fileName,
    1280,
    800,
    `<div style="position:relative;height:100%;display:flex;align-items:center;padding:0 72px;gap:56px">
      ${glyphs(10, 64, 560, 800)}
      <div style="position:relative;flex:0 0 470px;display:flex;flex-direction:column;gap:28px">
        <div class="brand" style="font-size:22px">${icon(40)}Transliterate</div>
        <h1 class="display" style="font-size:54px;line-height:1.05;font-weight:700">${title}</h1>
        <p style="font-size:22px;line-height:1.5;color:rgba(237,234,226,0.75)">${text}</p>
      </div>
      <div style="position:relative;flex:1;height:100%;display:flex;align-items:center;justify-content:center">${visual}</div>
    </div>`,
  );

const popupImage = (src, width = 440) =>
  `<img class="popup" src="${src}" style="width:${width}px;height:${width * 1.5}px">`;

const clickSpelling = page => page.getByRole("button", { name: /^Spelling:/ }).click();

fs.mkdirSync(out, { recursive: true });

await render(
  "store-icon-128.png",
  128,
  128,
  `<div style="width:128px;height:128px;display:flex;align-items:center;justify-content:center;background:transparent">${icon(
    96,
  )}</div>
   <style>body{background:transparent}</style>`,
  { transparent: true },
);

await screenshot("screenshot-1.png", {
  title: `Names in <span class="gold">52 languages</span>`,
  text: "Transliterate people, places and brands from any of 52 languages into any other, spelled the way that language writes them.",
  visual: popupImage(
    await popupShot({
      mode: "light",
      from: "ru",
      to: "en",
      text: "Фёдор Достоевский\nАнна Ахматова\nСанкт-Петербург",
    }),
  ),
});

const kyiv = await popupShot({ mode: "light", from: "auto", to: "en", text: "Київ" });
await screenshot("screenshot-2.png", {
  title: `Right-click <span class="gold">any text</span>`,
  text: "Select a name on a page and pick Transliterate in the menu. The popup opens with the language already detected.",
  visual: `<div style="position:relative;width:600px;height:640px">
      <div style="position:absolute;left:0;top:60px;width:380px;height:520px;border-radius:18px;background:#fff;color:#1B1922;padding:36px 32px;box-shadow:0 30px 80px rgba(0,0,0,0.45)">
        <div style="font-size:30px;font-weight:600;margin-bottom:18px">Київ</div>
        <p style="font-size:19px;line-height:1.6"><span style="background:#B4D5FE;padding:1px 0">Київ</span> — столиця і найбільше місто України.</p>
        <div style="height:150px"></div>
        ${[100, 92, 70, 0, 98, 88, 60]
          .map(width =>
            width
              ? `<div style="height:12px;width:${width}%;background:#E6E7EA;border-radius:6px;margin-top:16px"></div>`
              : `<div style="height:14px"></div>`,
          )
          .join("")}
      </div>
      <div style="position:absolute;left:40px;top:196px;width:270px;border-radius:10px;background:#fff;color:#1B1922;padding:6px 0;font-size:16px;box-shadow:0 12px 40px rgba(0,0,0,0.35),0 0 0 1px rgba(0,0,0,0.08)">
        <div style="padding:8px 18px">Copy</div>
        <div style="height:1px;background:#E6E7EA;margin:6px 0"></div>
        <div style="padding:8px 18px;display:flex;gap:10px;align-items:center;background:#ECEEF2">${icon(
          18,
        )}Transliterate “Київ”</div>
        <div style="height:1px;background:#E6E7EA;margin:6px 0"></div>
        <div style="padding:8px 18px">Print…</div>
        <div style="padding:8px 18px">Inspect</div>
      </div>
      <div style="position:absolute;right:0;top:95px">${popupImage(kyiv, 300)}</div>
    </div>`,
});

await screenshot("screenshot-3.png", {
  title: `Any script <span class="gold">to any script</span>`,
  text: "Not just to Latin: Hindi to Hebrew, Japanese to Arabic, Greek to Armenian, and every other pair. In light or dark mode.",
  visual: popupImage(
    await popupShot({ mode: "dark", from: "hi", to: "he", text: "मुंबई\nकोलकाता" }),
  ),
});

await screenshot("screenshot-4.png", {
  title: `Pick the <span class="gold">spelling</span>`,
  text: "Orthographic re-spells a name by the target language's rules (Tschengdu in German); established keeps the usual form (Chengdu).",
  visual: popupImage(
    await popupShot({ mode: "light", from: "zh", to: "de", text: "成都", act: clickSpelling }),
  ),
});

await screenshot("screenshot-5.png", {
  title: `Offline and <span class="gold">private</span>`,
  text: "Transliteration runs entirely inside the extension, even offline. No account, no ads, no tracking.",
  visual: popupImage(await popupShot({ mode: "dark", from: "hy", to: "ka", text: "" })),
});

await render(
  "small-promo-440x280.png",
  440,
  280,
  `<div style="position:relative;height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 36px;gap:14px">
    ${glyphs(7, 46, 440, 280)}
    <div style="position:relative">${icon(64)}</div>
    <div class="display" style="position:relative;font-size:40px;font-weight:700;line-height:1">Transliterate</div>
    <div style="position:relative;font-size:19px;color:rgba(237,234,226,0.8)">Names between <span class="gold" style="font-weight:600">52 languages</span>, offline</div>
  </div>`,
);

const EXAMPLES = [
  ["Pierre Richard", "Пьер Ришар"],
  ["Sean Connery", "숀 코너리"],
  ["Λάρισα", "Լարիսա"],
  ["青森", "أوموري"],
  ["Копривщица", "Koprivštica"],
];

await render(
  "marquee-promo-1400x560.png",
  1400,
  560,
  `<div style="position:relative;height:100%;display:flex;align-items:center;padding:0 88px;gap:72px">
    ${glyphs(12, 70, 1400, 560)}
    <div style="position:relative;flex:1;display:flex;flex-direction:column;gap:22px">
      ${icon(84)}
      <div class="display" style="font-size:68px;font-weight:700;line-height:1">Transliterate</div>
      <div style="font-size:26px;line-height:1.45;color:rgba(237,234,226,0.8)">Names between <span class="gold" style="font-weight:600">52 languages</span> and their scripts,<br>offline, from the toolbar or the right-click menu</div>
    </div>
    <div style="position:relative;flex:0 0 520px;display:flex;flex-direction:column;gap:12px">
      ${EXAMPLES.map(
        ([
          from,
          to,
        ]) => `<div style="display:flex;align-items:center;gap:18px;padding:16px 24px;border-radius:16px;background:${DARK_PAPER};box-shadow:0 0 0 1px rgba(255,255,255,0.08);font-size:26px">
          <span style="flex:1">${from}</span><span class="gold">→</span><span style="flex:1;text-align:right">${to}</span>
        </div>`,
      ).join("")}
    </div>
  </div>`,
);

await browser.close();
server.close();
