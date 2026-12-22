// Compresses trees baked in the browser with ez-tree (see CREDITS.md). usage: node tools/trees.mjs <dir with *.glb and *.png>
import fs from 'node:fs'; import sharp from 'sharp'; import { io } from './lib.mjs';
import { simplify, weld, dedup, meshopt, textureCompress, prune } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const D = process.argv[2];
for (const f of fs.readdirSync(D)) { if (f.endsWith('.png')) await sharp(`${D}/${f}`).webp({ quality: 88, alphaQuality: 90 }).toFile(`public/trees/${f.replace('.png', '.webp')}`); if (!f.endsWith('.glb')) continue; const d = await io.read(`${D}/${f}`);
  await d.transform(dedup(), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 85 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`public/trees/${f}`, d); console.log(f, fs.statSync(`public/trees/${f}`).size >> 10, 'KB'); }
