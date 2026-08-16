import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { featureCounts, HOUSE_FEATURES } from "../src/lib/house-features";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const counts = featureCounts();
const when = new Date().toLocaleDateString("en-US", { dateStyle: "long" });
const groups = HOUSE_FEATURES.map((group) => {
  const items = group.items
    .map((item) => {
      const badges = [
        item.quiet ? `<span class="badge miss">Easy to miss</span>` : "",
        item.who === "admin" ? `<span class="badge admin">Admin</span>` : "",
      ].join("");
      return `<li>
        <div class="row"><h3>${esc(item.name)}</h3>${badges}</div>
        <p class="where">${esc(item.where)}</p>
        <p class="blurb">${esc(item.blurb)}</p>
      </li>`;
    })
    .join("");
  return `<section>
    <h2>${esc(group.title)}</h2>
    <p class="intro">${esc(group.intro)}</p>
    <ul>${items}</ul>
  </section>`;
}).join("");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Let Hannan Cook — House Guide</title>
  <style>
    @page { size: letter; margin: 0.7in 0.75in; }
    html, body { margin: 0; background: #f6f0e6; color: #2a241f; font: 11.5pt/1.45 "Iowan Old Style", Palatino, Georgia, serif; }
    header { border-bottom: 3px solid #5a6b45; padding-bottom: 14px; margin-bottom: 22px; }
    h1 { font-size: 28pt; font-weight: 600; margin: 0; color: #5a6b45; }
    .lede { margin: 8px 0 0; color: #5c534c; }
    .meta { margin: 6px 0 0; font-size: 10pt; color: #5a6b45; font-weight: 600; }
    section { break-inside: avoid; margin: 0 0 22px; padding: 14px 16px 8px; background: #fffbf4; border: 1px solid #e4d8c8; border-radius: 12px; }
    h2 { font-size: 16pt; margin: 0; color: #c24b2a; }
    .intro { margin: 4px 0 10px; color: #5c534c; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { padding: 10px 0; border-top: 1px solid #e4d8c8; break-inside: avoid; }
    li:first-child { border-top: 0; padding-top: 0; }
    .row { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: baseline; }
    h3 { font-size: 12pt; margin: 0; }
    .badge { font: 600 8pt/1.2 system-ui, sans-serif; letter-spacing: 0.04em; text-transform: uppercase; border-radius: 999px; padding: 2px 7px; }
    .miss { background: #e8d5a3; color: #2a241f; }
    .admin { background: #e4ead8; color: #5a6b45; }
    .where { margin: 2px 0 0; font: 600 9.5pt system-ui, sans-serif; color: #5a6b45; }
    .blurb { margin: 4px 0 0; }
    footer { margin-top: 18px; font-size: 9.5pt; color: #5c534c; }
  </style>
</head>
<body>
  <header>
    <h1>Let Hannan Cook</h1>
    <p class="lede">House guide — what the app does today. Same list as Admin → Guide.</p>
    <p class="meta">${when} · ${counts.total} features · ${counts.quiet} easy to miss · ${counts.admin} admin-only</p>
  </header>
  ${groups}
  <footer>We do not scrape Instagram, YouTube, Target, Walmart, or DoorDash. Recipes and photos come from public catalogs.</footer>
</body>
</html>
`;

const root = path.join(import.meta.dirname, "..");
const tmp = path.join(root, "data", "runtime");
mkdirSync(tmp, { recursive: true });
const htmlFile = path.join(tmp, "guide.html");
const pdfFile = path.join(root, "Let-Hannan-Cook-Guide.pdf");
writeFileSync(htmlFile, html);

const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
execFileSync(
  chrome,
  ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${pdfFile}`, `file://${htmlFile}`],
  { stdio: "inherit" },
);
console.log(pdfFile);
