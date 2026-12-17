// Run with the directory containing a local Sharp install as the optional argument.
// Keep the original raster alpha, but paint the gold inside a standalone SVG.
// An <img> then has no CSS mask/background fill for forced-dark to reinterpret.
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.argv[2] || '.', 'package.json'));
const sharp = require('sharp');
const assets = new URL('../public/assets/', import.meta.url);
for (const [source, output] of [
  ['couple-calligraphy-bride-final.png', 'couple-calligraphy-bride-gold.svg'],
  ['couple-calligraphy-groom-final.png', 'couple-calligraphy-groom-gold.svg'],
  ['ganesha-seal-engraving.png', 'ganesha-seal-gold.svg'],
]) {
  const original = await readFile(new URL(source, assets));
  const { width, height } = await sharp(original).metadata();
  const alpha = await sharp(original).extractChannel('alpha').raw().toBuffer();
  // These consumers use only alpha. Encode a constant RGB fill with the original opacity.
  const mask = await sharp({
    create: { width, height, channels: 3, background: '#ffffff' },
  }).joinChannel(alpha, { raw: { width, height, channels: 1 } })
    .webp({ lossless: true, effort: 6 }).toBuffer();
  if (source === 'ganesha-seal-engraving.png') {
    await writeFile(new URL('ganesha-seal-engraving.webp', assets), mask);
  }
  const data = mask.toString('base64');
  await writeFile(new URL(output, assets), `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><filter id="gold" color-interpolation-filters="sRGB"><feFlood flood-color="#cdb38b"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>
  <image width="${width}" height="${height}" href="data:image/webp;base64,${data}" filter="url(#gold)"/>
</svg>\n`);
}
