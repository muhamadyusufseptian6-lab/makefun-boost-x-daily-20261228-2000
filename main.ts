// Boost-X Daily 28 Dec 2026 entry program.
// Validates POSTS.json (1-4 X status URLs, one account, never
// @makefunai) and copies it byte-for-byte into the output dir.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR || here;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(here, "out");

function fail(message) {
  console.error(`posts check failed: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(botDir, "POSTS.json"));
let parsed;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch {
  fail("POSTS.json is not valid JSON");
}

const posts = parsed && parsed.posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail("POSTS.json must list between 1 and 4 posts");
}

const statusPattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)\/?(?:[?#].*)?$/;

const seenIds = new Set();
let account = null;
for (const entry of posts) {
  if (typeof entry !== "string") fail("every post must be a URL string");
  const match = statusPattern.exec(entry.trim());
  if (!match) fail(`not an X status URL: ${entry}`);
  const handle = match[1].toLowerCase();
  const id = match[2];
  if (handle === "makefunai") fail("posts must not be by @makefunai");
  if (handle === "i") fail("name the account, not the /i/web/ form");
  if (id.length < 10 || /^0+$/.test(id)) fail(`placeholder post id: ${id}`);
  if (seenIds.has(id)) fail(`duplicate post id: ${id}`);
  seenIds.add(id);
  if (account === null) account = handle;
  else if (account !== handle) fail("all posts must share one X account");
}

mkdirSync(outDir, { recursive: true });
const destination = join(outDir, "POSTS.json");
writeFileSync(destination, raw);
const copied = readFileSync(destination);
if (!copied.equals(raw)) fail("copied POSTS.json differs from the source");

console.log(`ok: ${posts.length} post(s) from @${account} copied to output`);
