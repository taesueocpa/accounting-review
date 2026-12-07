/**
 * Verify that every citation in a review memo exists. Exits with code 1 if a cited paragraph
 * or Q&A cannot be found.
 *
 *   node verify-citations.mjs <memo.md>
 *
 * A paragraph number written from memory must not reach the working papers, so each citation
 * is looked up on the mykifrs server.
 *
 * Token: environment variable EOCPA_TOKEN (https://eocpa.kr/token). Without it the script
 * prints the extracted citations and exits with code 2, so that "not verified" can be told
 * apart from "verified and passed".
 *
 * Exit codes: 0 every citation exists, 1 a citation does not exist or none was found,
 * 2 no token (not verified), 64 missing argument.
 *
 * Recognized citation formats (one paragraph or document per bracket):
 *   [K-IFRS 1115 문단 35]      [K-IFRS 제1116호 문단 B34]
 *   [일반기업회계기준 16장 문단 16.10]   [일반기업회계기준 16장 문단 실16.19]
 *   [회계기준원 2020-I-KQA014]  [금융감독원 금감원2007-014]  [신속처리질의 SSI-35609]
 */
import { readFileSync } from "node:fs";

const MCP = process.env.MYKIFRS_URL ?? "https://mykifrs.eocpa.kr/mcp";
const TOKEN = process.env.EOCPA_TOKEN ?? "";
const file = process.argv[2];
if (!file) {
  console.error("Usage: node verify-citations.mjs <memo.md>");
  process.exit(64);
}
const text = readFileSync(file, "utf8");

// ── Citation extraction ──────────────────────────────────────────
/** Standard paragraph -> unique_key. Paragraph numbers are not digits only (B34, IE325, 6.1.1, 한129.1, 20A). */
const paraRe = /\[(?:K-IFRS|한국채택국제회계기준)\s*(?:제)?(\d{4})(?:호)?\s*문단\s*([A-Za-z가-힣]*[\d.]+[A-Za-z]?)\]/g;
const gaapRe = /\[일반기업회계기준\s*(?:제)?(\d{1,2})(?:장)?\s*문단\s*([A-Za-z가-힣]*[\d.]+[A-Za-z]?)\]/g;
const qnaRe = /\[(?:회계기준원|금융감독원|신속처리질의|IFRS 해석위원회[^\]]*)\s+([A-Za-z0-9가-힣\-.]+)\]/g;

const paragraphs = new Map(); // unique_key -> citation as written in the memo
const qnas = new Map();
for (const m of text.matchAll(paraRe)) paragraphs.set(`${m[1]}-${m[2]}`, m[0]);
for (const m of text.matchAll(gaapRe)) paragraphs.set(`${m[1]}-${m[2]}`, m[0]);
for (const m of text.matchAll(qnaRe)) qnas.set(m[1], m[0]);

const total = paragraphs.size + qnas.size;
if (total === 0) {
  console.error(`No citation found: ${file}\n  A review memo without citations has no evidence references. Check the citation format.`);
  process.exit(1);
}

if (!TOKEN) {
  console.log(`Extracted ${total} citations (EOCPA_TOKEN is not set; not verified)`);
  for (const k of paragraphs.keys()) console.log(`  paragraph ${k}`);
  for (const k of qnas.keys()) console.log(`  Q&A ${k}`);
  process.exit(2);
}

// ── Remote lookup ────────────────────────────────────────────────
let id = 0;
async function call(name, args) {
  const res = await fetch(MCP, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "x-eocpa-token": TOKEN,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method: "tools/call", params: { name, arguments: args } }),
  });
  if (!res.ok) throw new Error(`${name} HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(`${name}: ${body.error.message}`);
  return JSON.parse(body.result.content[0].text);
}

const bad = [];
const results = await Promise.allSettled([
  ...[...paragraphs.keys()].map(async (key) => {
    const r = await call("get_paragraph", { unique_key: key, context: 0 });
    // A key can carry a "-N" suffix on the server ("1109-B2.7" is stored as "1109-B2.7-1"). The miss then
    // returns `similar` candidates; one whose para_num equals the cited number means the paragraph exists.
    const para = key.slice(key.indexOf("-") + 1);
    const exists = Array.isArray(r.similar) && r.similar.some((s) => String(s.para_num) === para);
    if (r.error && !exists) bad.push(`paragraph ${key}: ${r.error}  <- ${paragraphs.get(key)}`);
  }),
  ...[...qnas.keys()].map(async (num) => {
    const r = await call("get_qna", { doc_number: num });
    if (r.error) bad.push(`Q&A ${num}: ${r.error}  <- ${qnas.get(num)}`);
  }),
]);
for (const r of results) if (r.status === "rejected") bad.push(`lookup failed: ${r.reason?.message ?? r.reason}`);

// ── Result ───────────────────────────────────────────────────────
// process.exit() is not called here. Exiting while the fetch sockets are still closing
// triggers a libuv assertion on Windows and changes the exit code. Set process.exitCode
// and let the event loop drain.
if (bad.length) {
  console.error(`Citation check failed for ${bad.length} of ${total}. Do not deliver the memo:`);
  for (const b of bad) console.error(`  ${b}`);
  process.exitCode = 1;
} else {
  console.log(`Citation check passed: ${paragraphs.size} paragraphs and ${qnas.size} Q&A exist`);
  process.exitCode = 0;
}
