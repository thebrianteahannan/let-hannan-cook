import { isTailscaleIp } from "./lan-share-ip";

export function isPrivateIp(ip: string) {
  const v = ip.replace("::ffff:", "");
  if (v === "127.0.0.1" || v === "::1" || v === "localhost") return true;
  const parts = v.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  if (parts[0] === 10) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (isTailscaleIp(v)) return true;
  return false;
}

export function clientIp(headers: Headers, fallback = "") {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return fallback;
}
