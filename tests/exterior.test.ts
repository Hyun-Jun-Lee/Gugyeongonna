import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../public/assets/buildings/", import.meta.url));
type GltfMetadata = {
  images?: { uri?: string }[];
  animations?: { name?: string }[];
};
function readGlbMetadata(bytes: Buffer): GltfMetadata {
  assert.equal(bytes.readUInt32LE(0), 0x46546c67, "valid GLB header");
  assert.equal(bytes.readUInt32LE(4), 2, "glTF 2 format");
  assert.equal(bytes.readUInt32LE(8), bytes.length, "complete GLB file");
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a, "JSON chunk comes first");
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString("utf8"));
}

test("deployed building models contain all referenced textures and usable door clips", async () => {
  const files = (await readdir(root)).filter(name => name.endsWith(".glb"));
  assert.ok(files.length > 0, "runtime building assets exist");
  let doors = 0;
  for (const name of files) {
    const metadata = readGlbMetadata(await readFile(path.join(root, name)));
    for (const image of metadata.images ?? []) {
      if (!image.uri || image.uri.startsWith("data:")) continue;
      const target = path.resolve(root, image.uri);
      const relative = path.relative(root, target);
      assert.ok(!relative.startsWith("..") && !path.isAbsolute(relative), "local texture reference");
      await access(target);
    }
    if (name.startsWith("door-rotate-")) {
      doors++;
      const clips = metadata.animations?.map(clip => clip.name) ?? [];
      assert.ok(clips.includes("open"), `${name} has opening animation`);
      assert.ok(clips.includes("close"), `${name} has closing animation`);
    }
  }
  assert.ok(doors > 0, "an animated entry door is deployed");
  const license = await readFile(new URL("../public/assets/licenses/kenney_building-kit.txt", import.meta.url), "utf8");
  assert.match(license, /CC0/);
});
