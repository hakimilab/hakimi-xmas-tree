/**
 * Pure Node.js bundler that creates hakimi-xmas-tree-standalone.html
 * (single portable file anyone can download, double-click, or share).
 * Keeps Three.js via jsDelivr ES importmap for ultra-clean zero-dependency portability.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname);
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'styles.css'), 'utf8');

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
const addonImports = [];

const bundledBody = MODULE_ORDER.map((relPath) => {
  let code = fs.readFileSync(path.join(root, relPath), 'utf8');

  // Collect external Three.js imports
  code = code.replace(/^import\s+\*\s+as\s+THREE\s+from\s+['"]three['"];?\r?\n/gm, () => {
    threeImports.add("import * as THREE from 'three';");
    return '';
  });
  code = code.replace(/^import\s+\{([^}]+)\}\s+from\s+['"](three\/addons\/[^'"]+)['"];?\r?\n/gm, (m) => {
    addonImports.push(m.trim());
    return '';
  });

  // Strip local relative ES module imports
  code = code.replace(/^import\s+[\s\S]*?from\s+['"]\.\/[^'"]+['"];?\r?\n/gm, '');

  // Strip export modifiers for single-scope module execution
  code = code.replace(/^export\s+(?=(const|let|var|function|class)\b)/gm, '');

  return `\n// ==== ${relPath} ====\n${code.trim()}\n`;
}).join('\n');

const finalModule = [
  ...threeImports,
  ...addonImports,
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
console.log(`Built ${path.basename(outPath)} (${kb} KB)`);
