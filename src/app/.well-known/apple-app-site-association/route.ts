import { NextResponse } from "next/server";
export function GET() {
  const team = process.env.APPLE_TEAM_ID;
  return NextResponse.json(
    {
      applinks: {
        apps: [],
        details: team
          ? [
              {
                appID: `${team}.com.zacharysturman.transactions`,
                paths: ["/invite/*"],
              },
            ]
          : [],
      },
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
