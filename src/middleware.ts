import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { clientIp, isPrivateIp } from "@/lib/allowlist";

export function middleware(request: NextRequest) {
  if (process.env.ALLOW_PRIVATE_ONLY !== "1") return NextResponse.next();
  const ip = clientIp(request.headers, request.headers.get("x-real-ip") || "");
  if (!ip || isPrivateIp(ip)) return NextResponse.next();
  return new NextResponse("This house app is LAN-only.", { status: 403 });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
