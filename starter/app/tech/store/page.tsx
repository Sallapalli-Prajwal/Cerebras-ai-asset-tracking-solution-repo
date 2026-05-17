"use client";

import { useCallback, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { getCurrentUserId } from "@/lib/auth";
import { formatApiError } from "@/lib/errors";
import { parseLocationScan, isAssetTag } from "@/lib/location";
import type { Asset } from "@/lib/types";
import { TechWorkflowShell } from "@/components/TechWorkflowShell";
import { ScanField } from "@/components/ScanField";
import { AssetPreview } from "@/components/AssetPreview";
import { ErrorBanner, SuccessBanner } from "@/components/StatusMessage";

type Step = "asset" | "location" | "done";

export default function TechStorePage() {
  const [step, setStep] = useState<Step>("asset");
  const [asset, setAsset] = useState<Asset | null>(null);
  const [result, setResult] = useState<Asset | null>(null);
  const [error, setError] = useState<ReturnType<typeof formatApiError> | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = useCallback(() => {
    setStep("asset");
    setAsset(null);
    setResult(null);
    setError(null);
    setSuccess(null);
  }, []);

  const onAsset = useCallback(async (value: string) => {
    setError(null);
    setSuccess(null);
    if (!isAssetTag(value)) {
      setError(formatApiError(new ApiError(400, "invalid_tag_format", "Invalid tag")));
      return;
    }
    setBusy(true);
    try {
      const a = await api.assets.get(value);
      setAsset(a);
      setStep("location");
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const onLocation = useCallback(
    async (value: string) => {
      if (!asset) return;
      const loc = parseLocationScan(value);
      if (!loc) {
        setError({
          title: "Location not recognized",
          message: "Scan a storage location barcode.",
          action: "Example: Lab-Building-A/Storage-1/SHELF-3",
        });
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/scans/store", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            asset_tag: asset.asset_tag,
            location: loc,
            user_id: getCurrentUserId(),
            scan_payload: value,
            was_in_service: asset.state === "in_service",
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new ApiError(res.status, data.error?.code ?? "store_failed", data.error?.message ?? "Store failed");
        }
        setResult(data.asset);
        setSuccess(`Stored ${asset.asset_tag}`);
        setStep("done");
      } catch (e) {
        setError(formatApiError(e, { state: asset.state }));
      } finally {
        setBusy(false);
      }
    },
    [asset],
  );

  const stepNum = step === "asset" ? 1 : step === "location" ? 2 : 2;

  return (
    <TechWorkflowShell
      title="Store"
      subtitle="Move an asset into storage — scan the asset, then the shelf."
      step={stepNum}
      totalSteps={2}
    >
      {success ? <SuccessBanner title={success} /> : null}
      {error ? <ErrorBanner error={error} onDismiss={() => setError(null)} /> : null}

      {step === "asset" && (
        <ScanField label="1. Scan asset tag" onScan={(v) => void onAsset(v)} disabled={busy} />
      )}

      {asset && step === "location" && (
        <>
          <AssetPreview asset={asset} />
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded p-3">
            Confirm this is the asset you&apos;re storing. Wrong tag? Scan again from step 1.
          </p>
          <ScanField
            label="2. Scan storage location"
            placeholder="Lab-Building-A/Storage-1/SHELF-3"
            onScan={(v) => void onLocation(v)}
            disabled={busy}
          />
        </>
      )}

      {result && step === "done" ? <AssetPreview asset={result} /> : null}
      {step === "done" ? (
        <button
          type="button"
          onClick={reset}
          className="w-full min-h-[48px] rounded-lg bg-blue-600 text-white font-semibold text-lg"
        >
          Store another
        </button>
      ) : null}
    </TechWorkflowShell>
  );
}
