// 記事の SVG の図は明るい配色に固定されているので、
// ビルド用にコピーした SVG へ暗い配色を足す。元の articles/ は変更しない。
// 使い方: node scripts/add-dark-theme-to-figures.js <global.css> <dir>...
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ブログのダークテーマの背景色を、blogv4 の global.css から読む。
function readDarkBackground(cssPath) {
  const css = readFileSync(cssPath, "utf8");
  const block = css.match(/html\[data-theme="dark"\]\s*\{([^}]*)\}/)?.[1];
  const color = block?.match(/--background:\s*([^;]+);/)?.[1].trim();
  if (!color) throw new Error(`${cssPath} にダークテーマの --background がありません`);
  return color;
}

// 背景と面はブログの背景色から作り、文字と差し色は暗い背景で読みやすい色にする。
function darkCss(background) {
  const lighten = percent => `color-mix(in srgb, white ${percent}%, var(--bg))`;
  return `
@media (prefers-color-scheme: dark) {
  :root {
    --bg: ${background};
    --surface: ${lighten(7)};
    --surface-soft: ${lighten(3)};
    --surface-subtle: ${lighten(2)};
    --surface-strong: ${lighten(10)};
    --text: #e6e9ec;
    --muted: #a0a8af;
    --line: ${lighten(12)};
    --line-strong: ${lighten(22)};
    --accent: #56c5d0;
    --blue: #82aae0;
    --green: #6cc2a0;
    --amber: #d9ab5a;
    --red: #e08585;
    --violet: #ab97dd;
  }
}
`;
}

function addDarkTheme(svg, css) {
  const isLightFigure =
    svg.includes("desk-svg-figure") && svg.includes("--bg: #f6f7f9;");
  if (!isLightFigure || svg.includes("prefers-color-scheme")) return svg;
  return svg.replace("</style>", () => `${css}</style>`);
}

const [globalCss, ...dirs] = process.argv.slice(2);
const css = darkCss(readDarkBackground(globalCss));
let count = 0;
for (const dir of dirs) {
  for (const entry of readdirSync(dir, { recursive: true })) {
    if (!entry.endsWith(".svg")) continue;
    const path = join(dir, entry);
    const before = readFileSync(path, "utf8");
    const after = addDarkTheme(before, css);
    if (after === before) continue;
    writeFileSync(path, after);
    count++;
  }
}
console.log(`✓ Added dark theme to ${count} figures`);
