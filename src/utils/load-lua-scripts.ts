import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

const luaDirPath = join(__dirname, "..", "lua");

export async function loadLuaScript(filename: string): Promise<string> {
  const fullPath = join(luaDirPath, filename);

  try {
    return await readFile(fullPath, "utf8");
  } catch {
    throw new Error(
      `Unable to read Lua script: ${fullPath}\n` +
        `CWD: ${process.cwd()}\n` +
        `Module dir: ${__dirname}`,
    );
  }
}
export async function loadAllLuaScripts(): Promise<Record<string, string>> {
  const fixedWindowScript = await loadLuaScript("fixed-window.lua");
  const tokenBucketScript = await loadLuaScript("token-bucket.lua");
  const slidingWindowScript = await loadLuaScript("sliding-window.lua");
  const leakyBucketScript = await loadLuaScript("leaky-bucket.lua");
  return {
    tokenBucket: tokenBucketScript,
    slidingWindow: slidingWindowScript,
    leakyBucket: leakyBucketScript,
    fixedWindow: fixedWindowScript,
  };
}
