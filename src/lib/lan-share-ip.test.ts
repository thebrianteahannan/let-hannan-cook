import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isTailscaleIp, pickShareIp, tailscaleShareUrlFrom } from "./lan-share-ip";

describe("share IP", () => {
  it("prefers a 192.168 Wi-Fi address over a Docker 172 address", () => {
    assert.equal(pickShareIp(["172.21.0.2", "192.168.68.62"]), "192.168.68.62");
  });

  it("ignores Docker bridge addresses when they are the only option", () => {
    assert.equal(pickShareIp(["172.21.0.2", "127.0.0.1"]), "");
  });

  it("reads a 192.168 address out of a URL", () => {
    assert.equal(pickShareIp(["http://192.168.68.62:8080"]), "192.168.68.62");
  });

  it("builds a Tailscale MagicDNS share URL", () => {
    assert.equal(
      tailscaleShareUrlFrom("brians-macbook-pro.tail123.ts.net.", "8080"),
      "http://brians-macbook-pro.tail123.ts.net:8080",
    );
    assert.equal(tailscaleShareUrlFrom("100.102.100.44", "8080"), "http://100.102.100.44:8080");
    assert.equal(tailscaleShareUrlFrom("192.168.68.62", "8080"), "");
    assert.equal(
      tailscaleShareUrlFrom("ignored", "8080", "https://brians-macbook-pro.tail123.ts.net/"),
      "https://brians-macbook-pro.tail123.ts.net",
    );
    assert.equal(isTailscaleIp("100.102.100.44"), true);
    assert.equal(isTailscaleIp("192.168.68.62"), false);
  });
});
