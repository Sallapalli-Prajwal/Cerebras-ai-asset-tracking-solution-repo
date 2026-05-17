import { NextRequest, NextResponse } from "next/server";
import { ApiError, createApiClient } from "@/lib/api-client";
import type { StoreScanInput } from "@/lib/types";

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = (await req.json()) as StoreScanInput & { was_in_service?: boolean };
    const api = createApiClient();
    const asset = await api.scans.store(body);

    if (body.was_in_service) {
      await api.mock.updateFacilities({
        tagged_id: body.asset_tag,
        rack_location: null,
      });
    }

    return NextResponse.json({ asset });
  } catch (err) {
    if (err instanceof ApiError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message, details: err.details } },
        { status: err.status },
      );
    }
    const message = err instanceof Error ? err.message : "Store failed";
    return NextResponse.json({ error: { code: "store_failed", message } }, { status: 500 });
  }
}
