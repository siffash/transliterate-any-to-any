import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const dir = path.dirname(fileURLToPath(import.meta.url));
const favicon = fs.readFileSync(path.join(dir, "../../public/favicon.svg"), "utf8");

const faviconBody = favicon.replace(/<\/?svg[^>]*>/g, "");
const [, arrows] = favicon.match(/<rect[^>]*\/>([\s\S]*)<\/svg>/);
const GOLD = favicon.match(/<rect[^>]*fill="([^"]+)"/)[1];
const SPLASH_LIGHT = "#FFFFFF";
const SPLASH_DARK = "#1A1822";

const svg = (body, size) =>
  `<svg viewBox="0 0 32 32" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

const scaled = (scale, body) =>
  `<g transform="translate(16 16) scale(${scale}) translate(-16 -16)">${body}</g>`;

const EXTENSION_ICONS = path.join(dir, "../../extension/public/icons");
const EXTENSION_ICON_SIZES = [16, 32, 48, 128];

const render = (fileName, body, size, background) =>
  sharp(Buffer.from(svg(body, size)))
    .flatten(background ? { background } : false)
    .png()
    .toFile(path.resolve(dir, fileName));

fs.mkdirSync(EXTENSION_ICONS, { recursive: true });

await Promise.all([
  render("icon-only.png", scaled(0.75, arrows), 1024, GOLD),
  render("icon-foreground.png", scaled(0.75, arrows), 1024),
  render("icon-background.png", "", 1024, GOLD),
  render("splash.png", scaled(0.16, faviconBody), 2732, SPLASH_LIGHT),
  render("splash-dark.png", scaled(0.16, faviconBody), 2732, SPLASH_DARK),
  ...EXTENSION_ICON_SIZES.map(size =>
    render(path.join(EXTENSION_ICONS, `icon-${size}.png`), faviconBody, size),
  ),
]);
