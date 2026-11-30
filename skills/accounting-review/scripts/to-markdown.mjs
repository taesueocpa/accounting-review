/**
 * Convert a contract file (hwp, hwpx, pdf, docx) to Markdown so that the skill can cite clauses.
 *
 *   node to-markdown.mjs <contract file> [output.md]
 *
 * Without an output path, the result is written as `<name>.md` next to the input file.
 *
 * Converter: kordoc. If it is not installed, the script prints the install command and exits
 * with code 3. An empty conversion result exits with code 4 and writes no file, because the
 * skill would read an empty file as a contract without clauses.
 *
 * Exit codes: 0 converted, 3 kordoc not installed, 4 empty result, 64 missing argument,
 * 65 unsupported format, 66 input file not found.
 */
import { writeFileSync, existsSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";

const input = process.argv[2];
if (!input) {
  console.error("Usage: node to-markdown.mjs <contract file> [output.md]");
  process.exit(64);
}
if (!existsSync(input)) {
  console.error(`File not found: ${input}`);
  process.exit(66);
}
const ext = extname(input).toLowerCase();
const out = process.argv[3] ?? join(dirname(input), basename(input, ext) + ".md");

if (![".hwp", ".hwpx", ".pdf", ".docx"].includes(ext)) {
  console.error(`Unsupported format: ${ext}. Only hwp, hwpx, pdf, and docx are converted. Read txt and md files directly.`);
  process.exit(65);
}

let parse, VERSION;
try {
  ({ parse, VERSION } = await import("kordoc"));
} catch {
  console.error(
    "kordoc is not installed. Install it in this skill's scripts directory:\n" +
      "  npm install kordoc\n" +
      "To proceed without it, ask the user to paste the contract text.",
  );
  process.exit(3);
}

const result = await parse(input);
const md = typeof result === "string" ? result : (result?.markdown ?? "");
if (!md.trim()) {
  console.error(`Conversion produced no text: ${input} (kordoc v${VERSION})\n  The file may be a scanned PDF or use an unsupported internal format. Ask the user for the text.`);
  process.exit(4);
}
writeFileSync(out, md, "utf8");
console.log(`Converted: ${out} (${md.length.toLocaleString()} characters, kordoc v${VERSION})`);
