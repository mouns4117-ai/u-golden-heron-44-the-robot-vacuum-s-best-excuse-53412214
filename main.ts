// The Robot Vacuum's Best Excuse — make.fun entry
// Writes one line (1-140 chars) to /output/entry.txt and verifies it by read-back.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "I skipped that spot on purpose \u2014 the dust there unionised and filed a grievance, so I'm legally required to negotiate first.";

const OUTPUT_DIR = "/output";
const OUTPUT_FILE = join(OUTPUT_DIR, "entry.txt");

function fail(message: string): never {
  throw new Error(message);
}

// Fail-fast gate validation, run at module load before any file work.
function validateGate(text: unknown): asserts text is string {
  if (typeof text !== "string") fail("entry must be a string");
  if (text.length < 1 || text.length > 140) {
    fail(`entry must be 1-140 characters, got ${text.length}`);
  }
  if (text.trim().length === 0) fail("entry must not be only whitespace");
  if (text.includes("\n") || text.includes("\r")) fail("entry must be a single line");
  if (text.charCodeAt(0) === 0xfeff) fail("entry must not start with a BOM");
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code < 0x20 && ch !== "\t") fail("entry must not contain control characters");
  }
  const encoded = Buffer.from(text, "utf8");
  if (encoded.length > 560) fail(`entry must be at most 560 bytes, got ${encoded.length}`);
  if (encoded.toString("utf8") !== text) fail("entry failed UTF-8 round-trip");
}

validateGate(ENTRY);
const bytes = Buffer.from(ENTRY, "utf8");

// Empty ONLY the contents of /output (it is a mounted directory; never remove it).
if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });
for (const name of readdirSync(OUTPUT_DIR)) {
  rmSync(join(OUTPUT_DIR, name), { recursive: true, force: true });
}

writeFileSync(OUTPUT_FILE, ENTRY, "utf8");

// Read back and verify: exact bytes and sha256.
const readBack = readFileSync(OUTPUT_FILE, "utf8");
if (readBack !== ENTRY) fail("read-back mismatch: entry.txt does not hold exactly the entry");
const sha = createHash("sha256").update(readBack, "utf8").digest("hex");
console.log(`wrote ${OUTPUT_FILE} (${ENTRY.length} chars, ${bytes.length} bytes, sha256 ${sha})`);
