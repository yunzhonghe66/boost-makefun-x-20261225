// boost-x-daily-20261225-2000 entry program.
// Reads POSTS.json, checks every listed X post address, and writes the
// normalized list to the output directory. Deterministic: same input,
// same bytes, exit code 0.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const POST_RE = /^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/[0-9]+$/;

function die(reason: string): never {
  console.error("invalid POSTS.json: " + reason);
  process.exit(1);
}

function parsePosts(text: string): string[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    die("not JSON");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    die("expected an object");
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 1 || keys[0] !== "posts") {
    die('expected exactly one key, "posts"');
  }
  const list = record.posts;
  if (!Array.isArray(list) || list.length < 1 || list.length > 4) {
    die("posts must hold 1 to 4 addresses");
  }
  const unique = new Set<string>();
  for (const item of list) {
    if (typeof item !== "string" || !POST_RE.test(item)) {
      die("bad post address " + JSON.stringify(item));
    }
    if (unique.has(item)) die("repeated post " + item);
    unique.add(item);
  }
  return list as string[];
}

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
let raw: string;
try {
  raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
} catch {
  die("POSTS.json unreadable");
}
const posts = parsePosts(raw!);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify({ posts }, null, 2) + "\n");
console.log(`validated ${posts.length} post(s)`);
