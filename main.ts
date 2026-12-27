// Entry for make.fun's "Boost make.fun's newest posts on X" bounty
// (boost-x-daily-20261226-2000). Node 22, standard library only.
//
// What it does: it reads POSTS.json from the repository root, checks that it
// names 1 to 4 well-formed, unique X post addresses, and copies it to the
// output directory. It exits 0 on success and 1 on any problem.
//
// The entry itself is the posts: four quote posts by @SSanqi93675 on X, each
// quoting a different @makefunai post, each carrying make.fun or @makefunai
// and the play code makefun-mittens-pottery-drizzle. The house reads POSTS.json
// from the repository and the posts' reposts, quotes and likes from X; nothing
// this program writes is scored.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POST_PATTERN =
  /^https?:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });

let raw;
try {
  raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not read POSTS.json from ${BOT_DIR}: ${err.message}`);
}

let parsed;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${err.message}`);
}

if (!parsed || !Array.isArray(parsed.posts)) {
  fail('POSTS.json must be an object of the form {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
}

if (parsed.posts.length < 1 || parsed.posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, got ${parsed.posts.length}`);
}

const seen = new Set();
let handle = null;
for (const url of parsed.posts) {
  if (typeof url !== 'string' || !POST_PATTERN.test(url)) {
    fail(`not a well-formed X post address: ${JSON.stringify(url)}`);
  }
  const match = url.match(POST_PATTERN);
  const postHandle = match[3];
  const id = match[4];
  // The status id must be all digits: a hand-edited POSTS.json with a
  // mistyped id (letters, a truncated number) is caught here with the
  // offending address named, instead of being copied on silently.
  if (!/^\d+$/.test(id) || id.length < 18) {
    fail(`post ${url} has a status id that is not a plausible all-digit X id: ${id}`);
  }
  // The entry's posts must all come from one X account, so a stray address
  // from another account is refused with the address named.
  if (handle === null) {
    handle = postHandle;
  } else if (postHandle !== handle) {
    fail(`post ${url} is from @${postHandle}, but the other posts are from @${handle}: all posts must come from one X account`);
  }
  if (seen.has(id)) {
    fail(`post ${id} is named more than once`);
  }
  seen.add(id);
}

try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`POSTS.json could not be copied to ${OUTPUT_DIR}: ${err.message}`);
}
