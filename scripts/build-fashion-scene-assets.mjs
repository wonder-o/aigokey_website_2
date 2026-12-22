import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import ts from "typescript";

const source = readFileSync(new URL("../src/data/studio-fashion-scenes.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const { fashionSceneCategories } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const root = fileURLToPath(new URL("../", import.meta.url));
const vlog = process.argv.includes("--vlog");
const input = path.join(root, "output/imagegen", vlog ? "vlog-scenes" : "fashion-scenes");
const assetDir = vlog ? "/assets/studio/vlog-scenes" : "/assets/studio/scenes";
const output = path.join(root, "public", assetDir);
mkdirSync(output, { recursive: true });
const report = [];
for (const category of fashionSceneCategories) {
  const tiles = [];
  for (const [index, scene] of category.scenes.entries()) {
    const original = path.join(input, scene.id + ".png");
    if (!existsSync(original)) continue;
    const metadata = await sharp(original).metadata();
    if (!metadata.width || !metadata.height) throw new Error(`Invalid image ${scene.id}`);
    const asset = path.join(output, scene.id + ".webp");
    await sharp(original).rotate().resize({ width: vlog ? 576 : 768, withoutEnlargement: true }).webp({ quality: 84 }).toFile(asset);
    report.push({ id: vlog ? "vlog-" + scene.id : scene.id, title: scene.title, photo: assetDir + "/" + scene.id + ".webp", width: metadata.width, height: metadata.height,
      sha256: createHash("sha256").update(readFileSync(original)).digest("hex"), bytes: readFileSync(asset).length });
    const thumbnail = await sharp(asset).resize(180, 240, { fit: "contain", background: "#eee" }).png().toBuffer();
    const label = Buffer.from(`<svg width="200" height="38"><rect width="200" height="38" fill="white"/><text x="10" y="15" font-family="Arial" font-size="11">${index + 1}. ${scene.id.replace(category.id + "-", "")}</text></svg>`);
    const left = (index % 6) * 200;
    const top = Math.floor(index / 6) * 278;
    tiles.push({ input: thumbnail, left: left + 10, top }, { input: label, left, top: top + 240 });
  }
  if (tiles.length) await sharp({ create: { width: 1200, height: 1390, channels: 3, background: "#fff" } })
    .composite(tiles).jpeg({ quality: 88 }).toFile(path.join(input, category.id + "-contact-sheet.jpg"));
}
writeFileSync(path.join(input, "asset-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(`Prepared ${report.length}/120 scene images, ${Math.round(report.reduce((sum, item) => sum + item.bytes, 0) / 1024)} KB total`);
if (report.length !== 120 && !process.argv.includes("--partial")) process.exitCode = 1;
