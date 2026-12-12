import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../find-video.mjs");

test("--list 递归子目录，按修改时间倒序并跳过空文件和缓存目录", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "find-video-"));
  try {
    const files = [
      ["old.mp4", "2026-01-01", "x"],
      ["new.mov", "2026-02-01", "x"],
      ["nested/older.m4v", "2025-12-01", "x"],
      ["placeholder.mkv", "2026-03-01", ""],
      ["Cache/cached.mp4", "2026-04-01", "x"],
    ];
    for (const [name, day, content] of files) {
      const file = path.join(directory, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
      fs.utimesSync(file, new Date(day), new Date(day));
    }

    const result = JSON.parse(
      execFileSync(process.execPath, [script, "--list", directory], { encoding: "utf8" }),
    );

    assert.equal(result.ok, true);
    assert.deepEqual(
      result.videos.map((video) => video.relativePath),
      ["new.mov", "old.mp4", path.join("nested", "older.m4v")],
    );
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
