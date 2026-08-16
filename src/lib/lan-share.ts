import fs from "fs";
import os from "os";
import path from "path";
import { ipv4, pickShareIp, tailscaleShareUrlFrom, tidyHost } from "@/lib/lan-share-ip";

function fromEnv() {
  return ipv4(process.env.SHARE_HOST || process.env.LAN_IP || "");
}

function fromLanFile() {
  const db = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
  const file = process.env.LAN_IP_FILE || path.join(path.dirname(db), "lan-ip");
  try {
    return ipv4(fs.readFileSync(file, "utf8"));
  } catch {
    return "";
  }
}

function fromIfaces() {
  const found: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list || []) {
      const family = String(net.family);
      if (net.internal || (family !== "IPv4" && family !== "4")) continue;
      found.push(net.address);
    }
  }
  return found;
}

export function lanShareUrl(port = "8080", requestHost = "") {
  const ip = pickShareIp([fromEnv(), fromLanFile(), requestHost, ...fromIfaces()]) || "localhost";
  return `http://${ip}:${port}`;
}

function dataFile(name: string) {
  const db = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "app.db");
  return path.join(path.dirname(db), name);
}

function fromTailscaleFile() {
  try {
    return tidyHost(fs.readFileSync(process.env.TAILSCALE_HOST_FILE || dataFile("tailscale-host"), "utf8"));
  } catch {
    return "";
  }
}

function fromTailscaleUrlFile() {
  try {
    return (fs.readFileSync(process.env.TAILSCALE_URL_FILE || dataFile("tailscale-url"), "utf8") || "").trim();
  } catch {
    return "";
  }
}

export function tailscaleShareUrl(port = "8080") {
  return tailscaleShareUrlFrom(
    process.env.TAILSCALE_HOST || fromTailscaleFile(),
    port,
    process.env.TAILSCALE_URL || fromTailscaleUrlFile(),
  );
}
