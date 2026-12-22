/**
 * Pure Node.js bundler that creates hakimi-xmas-tree-standalone.html
 * (single portable file anyone can download, double-click, or share).
 * Embeds all lightweight Hakimi sticker PNGs as base64 data URIs so Mode 2
 * Polaroids and Mode 4 Snow Globe work 100% offline on double-click.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname);
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'styles.css'), 'utf8');

// Embed all assets/stickers/*.png as base64 data URIs for 100% offline portability
const stickersDir = path.join(root, 'assets', 'stickers');
const embeddedStickers = {};
if (fs.existsSync(stickersDir)) {
  const files = fs.readdirSync(stickersDir)
    .filter((f) => /^\d{2}\.png$/i.test(f))
    .sort();
  for (const file of files) {
    const key = file.slice(0, 2);
    const b64 = fs.readFileSync(path.join(stickersDir, file)).toString('base64');
    embeddedStickers[key] = `data:image/png;base64,${b64}`;
  }
}

const stickerPrelude = `window.__HAKIMI_STICKERS__ = ${JSON.stringify(embeddedStickers)};`;

// Dependency-ordered local module list (strips relative import/export statements cleanly)
const MODULE_ORDER = [
  'js/themes.js',
  'js/shaders.js',
  'js/audio.js',
  'js/polaroids.js',
  'js/geometry.js',
  'js/globeScene.js',
  'js/asciiRenderer.js',
  'js/gestures.js',
  'js/app.js',
];

const threeImports = new Set();
const addonImports = new Set();

const bundledBody = MODULE_ORDER.map((relPath) => {
  let code = fs.readFileSync(path.join(root, relPath), 'utf8');

  // Collect external Three.js imports
  code = code.replace(/^import\s+\*\s+as\s+THREE\s+from\s+['"]three['"];?\r?\n/gm, () => {
    threeImports.add("import * as THREE from 'three';");
    return '';
  });
  code = code.replace(/^import\s+\{([^}]+)\}\s+from\s+['"](three\/addons\/[^'"]+)['"];?\r?\n/gm, (m) => {
    addonImports.add(m.trim());
    return '';
  });

  // Strip local relative ES module imports
  code = code.replace(/^import\s+[\s\S]*?from\s+['"]\.\/[^'"]+['"];?\r?\n/gm, '');

  // Strip export modifiers for single-scope module execution
  code = code.replace(/^export\s+(?=(async\s+)?(const|let|var|function|class)\b)/gm, '');

  return `\n// ==== ${relPath} ====\n${code.trim()}\n`;
}).join('\n');

const finalModule = [
  ...threeImports,
  ...addonImports,
  '',
  '// ==== Embedded Hakimi Stickers (Base64 Data URIs) ====',
  stickerPrelude,
  bundledBody,
].join('\n');

let out = indexHtml.replace(
  '<link rel="stylesheet" href="css/styles.css" />',
  `<style>\n${css}\n</style>`,
);

out = out.replace(
  '<script type="module" src="js/app.js"></script>',
  `<script type="module">\n${finalModule}\n</script>`,
);

const outPath = path.join(root, 'hakimi-xmas-tree-standalone.html');
fs.writeFileSync(outPath, out, 'utf8');
const kb = (Buffer.byteLength(out, 'utf8') / 1024).toFixed(1);
const stickerCount = Object.keys(embeddedStickers).length;
console.log(`Built ${path.basename(outPath)} (${kb} KB, ${stickerCount} embedded stickers)`);
