import Link from "next/link";
import { createApiClient } from "@/lib/api-client";
import { formatLocation } from "@/lib/location";
import { formatTimestamp } from "@/lib/format";
import { StateBadge } from "@/components/StateBadge";
import { EventTimeline } from "@/components/EventTimeline";

export default async function ManagerAssetDetailPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<React.ReactElement> {
  const { tag } = await params;
  const api = createApiClient();

  let asset;
  let events;
  try {
    [asset, events] = await Promise.all([api.assets.get(tag), api.assets.history(tag)]);
  } catch {
    return (
      <div className="space-y-4">
        <Link href="/manager" className="text-sm text-blue-700 hover:underline">
          ← Back to register
        </Link>
        <h1 className="text-2xl font-bold">Asset not found</h1>
        <p className="text-gray-600">
          No asset with tag <span className="font-mono">{tag}</span>. Check the tag or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <Link href="/manager" className="text-sm text-blue-700 hover:underline">
        ← Back to register
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-mono font-bold">{asset.asset_tag}</h1>
          <StateBadge state={asset.state} />
        </div>
        <p className="text-lg text-gray-700">
          {asset.manufacturer} {asset.model}
        </p>
        <dl className="grid sm:grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-gray-500">Serial</dt>
            <dd className="font-mono">{asset.serial}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Custodian</dt>
            <dd>{asset.custodian}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-gray-500">Location</dt>
            <dd>{formatLocation(asset.location)}</dd>
          </div>
          {asset.procurement_note ? (
            <div className="sm:col-span-2 bg-amber-50 border border-amber-200 rounded p-3">
              <dt className="text-amber-800 font-medium">Procurement note</dt>
              <dd className="mt-1 text-amber-900">{asset.procurement_note}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-gray-500">Updated</dt>
            <dd>{formatTimestamp(asset.updated_at)}</dd>
          </div>
        </dl>
      </header>

      <section>
        <h2 className="text-lg font-semibold mb-4">Scan history</h2>
        <p className="text-sm text-gray-500 mb-4">
          Newest first — each row is evidence of a physical action.
        </p>
        <EventTimeline events={events} />
      </section>
    </div>
  );
}
