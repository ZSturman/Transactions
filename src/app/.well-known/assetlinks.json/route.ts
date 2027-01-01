import { NextResponse } from "next/server";
export function GET() {
  const fingerprints = (process.env.ANDROID_APP_LINK_SHA256 || "")
    .split(",")
    .map((v) => v.trim())
    .filter((v) => /^([A-Fa-f0-9]{2}:){31}[A-Fa-f0-9]{2}$/.test(v));
  return NextResponse.json(
    fingerprints.length
      ? [
          {
            relation: ["delegate_permission/common.handle_all_urls"],
            target: {
              namespace: "android_app",
              package_name: "com.zacharysturman.transactions",
              sha256_cert_fingerprints: fingerprints,
            },
          },
        ]
      : [],
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
