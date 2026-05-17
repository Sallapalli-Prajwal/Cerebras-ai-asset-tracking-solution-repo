import { NextRequest, NextResponse } from "next/server";
import { ApiError, createApiClient } from "@/lib/api-client";
import { locationToRackString } from "@/lib/location";
import type { DeployScanInput } from "@/lib/types";

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = (await req.json()) as DeployScanInput;
    const api = createApiClient();
    const asset = await api.scans.deploy(body);

    const rack = locationToRackString(body.location);
    await api.mock.updateFacilities({
      tagged_id: body.asset_tag,
      rack_location: rack,
    });
    await api.mock.updateFinance({
      tag: body.asset_tag,
      site: body.location.site,
      status: "capitalized",
      capitalized_on: new Date().toISOString().slice(0, 10),
    });

    return NextResponse.json({ asset });
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message, details: err.details } },
        { status: err.status },
      );
    }
    const message = err instanceof Error ? err.message : "Deploy failed";
    return NextResponse.json({ error: { code: "deploy_failed", message } }, { status: 500 });
  }
}
