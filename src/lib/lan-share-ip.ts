export function ipv4(raw: string) {
  const match = (raw || "").trim().match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/);
  return match?.[1] || "";
}

export function tidyHost(raw: string) {
  return (raw || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .split("/")[0]
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
}

export function isTailscaleIp(ip: string) {
  const parts = ipv4(ip).split(".").map(Number);
  return parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127;
}

export function tailscaleShareUrlFrom(host: string, port = "8080", explicitUrl = "") {
  const url = (explicitUrl || "").trim().replace(/\/$/, "");
  if (url) return url;
  const name = tidyHost(host);
  if (!name) return "";
  if (name.toLowerCase().endsWith(".ts.net") || isTailscaleIp(name)) return `http://${name}:${port}`;
  return "";
}

export function isDockerBridgeIp(ip: string) {
  const parts = ip.split(".").map(Number);
  return parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31;
}

export function pickShareIp(candidates: string[]) {
  const ips = candidates.map(ipv4).filter(Boolean);
  return (
    ips.find((ip) => ip.startsWith("192.168.")) ||
    ips.find((ip) => ip.startsWith("10.")) ||
    ips.find((ip) => ip !== "127.0.0.1" && ip !== "0.0.0.0" && !isDockerBridgeIp(ip)) ||
    ""
  );
}
