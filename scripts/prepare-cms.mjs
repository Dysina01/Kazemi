import { cp, mkdir, readFile, writeFile, readdir } from "node:fs/promises";

const root = process.cwd();
const config = {
  supabaseUrl: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zswytqpywziheafjaoik.supabase.co",
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_rtOnz4UZSsQDOjq_RrYL_A_1PMCPGxT",
};

await mkdir(`${root}/public/admin`, { recursive: true });
await cp(`${root}/cms`, `${root}/public/admin`, { recursive: true, force: true });
await mkdir(`${root}/public/assets`, { recursive: true });
for (const entry of await readdir(`${root}/public/cms-assets`)) {
  await cp(`${root}/public/cms-assets/${entry}`, `${root}/public/assets/${entry}`, { force: true });
}
await writeFile(`${root}/public/admin/config.js`, `window.CMS_CONFIG=${JSON.stringify(config)};\n`);

const cmsPage = await readFile(`${root}/public/admin/index.html`, "utf8");
if (!cmsPage.includes("/admin/config.js")) throw new Error("CMS config entry was not found in the copied panel.");
console.log("Prepared the Portfolio CMS at /admin.");
