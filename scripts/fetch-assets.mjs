// (Trees were tried and dropped: 96-205 MB each is far too heavy for the web.)
// Downloads CC0 assets from Poly Haven (https://polyhaven.com, all assets CC0 1.0) into /public/assets.
// Usage: node scripts/fetch-assets.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../public/assets/", import.meta.url));
const API = "https://api.polyhaven.com/files/";
const TEXTURES = { grass: "grass_path_2", wall: "beige_wall_001", pavers: "concrete_pavers", fence: "brown_planks_03", roofMetal: "corrugated_iron", roofSlate: "roof_slates_02", slab: "concrete_floor_worn_001" };
const MODELS = ["potted_plant_01", "planter_box_01", "shrub_04", "outdoor_table_chair_set_01", "painted_wooden_bench", "concrete_cat_statue", "watering_can_metal_01"];
const HDRI = "kloofendal_48d_partly_cloudy_puresky";

const get = async (url) => {
  const r = await fetch(url, { headers: { "User-Agent": "catmax-concept-asset-fetch" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
};
const save = async (url, rel) => {
  const path = ROOT + rel;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.from(await (await get(url)).arrayBuffer()));
};

const credits = [];
for (const [name, id] of Object.entries(TEXTURES)) {
  const f = await (await get(API + id)).json();
  for (const [slot, key] of [["diff", "Diffuse"], ["nor", "nor_gl"], ["rough", "Rough"]]) {
    const u = f[key]?.["1k"]?.jpg?.url;
    if (u) await save(u, `textures/${name}/${slot}.jpg`);
  }
  credits.push(`texture ${id} -> textures/${name}`);
  console.log("texture", name);
}
{
  const f = await (await get(API + HDRI)).json();
  await save(f.hdri["1k"].hdr.url, "hdri/sky.hdr");
  credits.push(`hdri ${HDRI} -> hdri/sky.hdr`);
  console.log("hdri");
}
for (const id of MODELS) {
  const f = await (await get(API + id)).json();
  const g = f.gltf["1k"].gltf;
  await save(g.url, `models/${id}/${id}.gltf`);
  for (const [rel, info] of Object.entries(g.include)) await save(info.url, `models/${id}/${rel}`);
  credits.push(`model ${id} -> models/${id}`);
  console.log("model", id);
}
writeFileSync(ROOT + "CREDITS.md", `# Third-party assets\n\nAll from [Poly Haven](https://polyhaven.com), released under CC0 1.0 (public domain). No attribution is required; credit is given anyway.\n\n${credits.map((c) => `- ${c}  (https://polyhaven.com/a/${c.split(" ")[1]})`).join("\n")}\n`);
