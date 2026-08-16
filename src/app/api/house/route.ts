import QRCode from "qrcode";
import { requireHost } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { lanShareUrl, tailscaleShareUrl } from "@/lib/lan-share";

async function qrFor(url: string) {
  if (!url) return "";
  return QRCode.toDataURL(url, { margin: 1, width: 280, color: { dark: "#2A241F", light: "#FFFBF4" } });
}

export async function GET(request: Request) {
  try {
    await requireHost();
    const port = process.env.PORT || "8080";
    const url = lanShareUrl(port, request.headers.get("host") || "");
    const tailscaleUrl = tailscaleShareUrl(port);
    const [qr, tailscaleQr] = await Promise.all([qrFor(url), qrFor(tailscaleUrl)]);
    return Response.json({ url, qr, tailscaleUrl, tailscaleQr });
  } catch (error) {
    return jsonError(error);
  }
}
