function fromCode(n: number) {
  if (!Number.isFinite(n) || n < 1 || n > 0x10ffff) return "";
  return String.fromCodePoint(n);
}

function decodeOnce(raw: string) {
  return raw
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:0*39|x0*27);|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&reg;/gi, "®")
    .replace(/&copy;/gi, "©")
    .replace(/&trade;/gi, "™")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => fromCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, n) => fromCode(Number(n)));
}

export function decodeHtml(raw: string) {
  if (!raw || !raw.includes("&")) return raw;
  let text = raw;
  for (let i = 0; i < 3 && text.includes("&"); i += 1) text = decodeOnce(text);
  return text.replace(/\s+/g, " ").trim();
}

export function sharePct(have: number, missing: number) {
  const n = have + missing;
  if (!n) return 100;
  return Math.round((100 * have) / n);
}

export function formatQty(n: number) {
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}
