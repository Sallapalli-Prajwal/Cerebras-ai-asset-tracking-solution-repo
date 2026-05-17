"use client";

import type { Asset } from "@/lib/types";
import { formatLocationShort } from "@/lib/format";
import { StateBadge } from "@/components/StateBadge";

export function AssetPreview({ asset }: { asset: Asset }) {
  return (
    <div className="rounded-lg border-2 border-gray-200 bg-gray-50 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xl font-bold">{asset.asset_tag}</span>
        <StateBadge state={asset.state} />
      </div>
      <p className="text-sm text-gray-600">
        {asset.manufacturer} {asset.model}
      </p>
      <p className="text-sm">
        <span className="text-gray-500">Serial:</span>{" "}
        <span className="font-mono">{asset.serial}</span>
      </p>
      <p className="text-sm">
        <span className="text-gray-500">Location:</span> {formatLocationShort(asset.location)}
      </p>
      <p className="text-sm">
        <span className="text-gray-500">Custodian:</span> {asset.custodian}
      </p>
    </div>
  );
}
