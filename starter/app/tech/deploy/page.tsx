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

export default function TechDeployPage() {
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
      if (!loc?.rack || !loc.ru || !loc.room) {
        setError({
          title: "Need full rack location",
          message: "Deploy requires site, room, rack, and RU.",
          action: "Scan: Lab-Building-A/Bay-12/Aisle-3/B-04/U18",
        });
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/scans/deploy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            asset_tag: asset.asset_tag,
            location: loc,
            user_id: getCurrentUserId(),
            scan_payload: value,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new ApiError(res.status, data.error?.code ?? "deploy_failed", data.error?.message ?? "Deploy failed");
        }
        setResult(data.asset);
        setSuccess(`Deployed ${asset.asset_tag} — in service`);
        setStep("done");
      } catch (e) {
        setError(formatApiError(e, { state: asset.state }));
      } finally {
        setBusy(false);
      }
    },
    [asset],
  );

  const stepNum = step === "asset" ? 1 : 2;

  return (
    <TechWorkflowShell
      title="Deploy"
      subtitle="Rack an asset — needs rack + RU on the location label."
      step={stepNum}
      totalSteps={2}
    >
      {success ? <SuccessBanner title={success} message="Facilities and finance updated." /> : null}
      {error ? <ErrorBanner error={error} onDismiss={() => setError(null)} /> : null}

      {step === "asset" && (
        <ScanField label="1. Scan asset tag" onScan={(v) => void onAsset(v)} disabled={busy} />
      )}

      {asset && step === "location" && (
        <>
          <AssetPreview asset={asset} />
          <ScanField
            label="2. Scan rack location (with RU)"
            placeholder="Lab-Building-A/Bay-12/Aisle-3/B-04/U18"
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
          Deploy another
        </button>
      ) : null}
    </TechWorkflowShell>
  );
}
