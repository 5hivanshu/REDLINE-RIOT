// Downloads the freely licensed source assets (see CREDITS.md). Usage: node tools/fetch.mjs <raw-dir>
import fs from 'node:fs'; import path from 'node:path';
const RAW = process.argv[2]; if (!RAW) throw new Error('usage: node tools/fetch.mjs <raw-dir>');
const save = async (url, to) => { const p = path.join(RAW, to); if (fs.existsSync(p)) return; const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.from(await r.arrayBuffer())); };
const gh = 'https://raw.githubusercontent.com/', CARS = {
  hyper: 'drcollect/collect-cars/main/models/full/hypercar.glb', wedge: 'drcollect/collect-cars/main/models/full/wedge.glb', rally: 'drcollect/collect-cars/main/models/full/rally.glb', endurance: 'drcollect/collect-cars/main/models/full/endurance.glb', streamliner: 'drcollect/collect-cars/main/models/full/streamliner.glb',
  italia: 'mrdoob/three.js/dev/examples/models/gltf/ferrari.glb', concept: 'KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/glTF-Binary/CarConcept.glb', e30: 'ahnuchen/auto-atlas/master/public/models/free_bmw_m3_e30.glb', sedan: 'ahnuchen/auto-atlas/master/public/models/tesla_2018_model_3.glb',
};
export const TEX = ['asphalt_pit_lane', 'rocky_terrain_02', 'rock_face_03', 'red_sand', 'cliff_side', 'snow_02', 'rock_face_04', 'concrete_floor_worn_001', 'concrete_wall_008', 'gravelly_sand'];
export const SKY = ['kloppenheim_06_puresky', 'belfast_sunset_puresky', 'rosendal_park_sunset_puresky', 'qwantani_dusk_2_puresky'];
export const PROPS = ['boulder_01', 'namaqualand_cliff_02', 'old_tyre', 'Barrel_01', 'quiver_tree_02'];
const api = async id => (await fetch('https://api.polyhaven.com/files/' + id)).json(), jobs = [];
for (const [k, u] of Object.entries(CARS)) jobs.push(save(gh + u, `cars/${k}.glb`));
for (const t of TEX) jobs.push(api(t).then(f => Promise.all([['Diffuse', 'diff'], ['nor_gl', 'nor']].map(([a, b]) => f[a] && save(f[a][t === 'asphalt_pit_lane' ? '2k' : '1k'].jpg.url, `tex/${t}_${b}.jpg`)))));
for (const s of SKY) jobs.push(api(s).then(f => save(f.tonemapped.url, `sky/${s}.jpg`)));
for (const m of PROPS) jobs.push(api(m).then(f => { const g = f.gltf['1k'].gltf; return Promise.all([save(g.url, `props/${m}/${m}.gltf`), ...Object.entries(g.include).map(([p, v]) => save(v.url, `props/${m}/${p}`))]); }));
const r = await Promise.allSettled(jobs); for (const x of r) if (x.status === 'rejected') console.log('FAILED', x.reason.message); console.log('done');
