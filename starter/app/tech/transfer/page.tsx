"use client";

import { useCallback, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { getCurrentUserId } from "@/lib/auth";
import { formatApiError } from "@/lib/errors";
import { isAssetTag, isBadgeId } from "@/lib/location";
import type { Asset } from "@/lib/types";
import { TechWorkflowShell } from "@/components/TechWorkflowShell";
import { ScanField } from "@/components/ScanField";
import { AssetPreview } from "@/components/AssetPreview";
import { ErrorBanner, SuccessBanner } from "@/components/StatusMessage";

type Step = "asset" | "badge" | "done";

export default function TechTransferPage() {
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
      setStep("badge");
    } catch (e) {
      setError(formatApiError(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const onBadge = useCallback(
    async (value: string) => {
      if (!asset) return;
      const badge = value.trim();
      if (!isBadgeId(badge)) {
        setError({
          title: "Not a valid badge",
          message: "Scan the receiving tech's badge (e.g. tech-mike).",
          action: "Manager badges work too: manager-paul",
        });
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const updated = await api.scans.transfer({
          asset_tag: asset.asset_tag,
          to_custodian: badge,
          user_id: getCurrentUserId(),
          scan_payload: badge,
        });
        setResult(updated);
        setSuccess(`Custody → ${badge}`);
        setStep("done");
      } catch (e) {
        setError(formatApiError(e, { state: asset.state }));
      } finally {
        setBusy(false);
      }
    },
    [asset],
  );

  return (
    <TechWorkflowShell
      title="Transfer custody"
      subtitle="Hand off an asset — you are the sender; scan their badge."
      step={step === "asset" ? 1 : 2}
      totalSteps={2}
    >
      {success ? <SuccessBanner title={success} message="State unchanged — only custodian updated." /> : null}
      {error ? <ErrorBanner error={error} onDismiss={() => setError(null)} /> : null}

      {step === "asset" && (
        <ScanField label="1. Scan asset tag" onScan={(v) => void onAsset(v)} disabled={busy} />
      )}

      {asset && step === "badge" && (
        <>
          <AssetPreview asset={asset} />
          <p className="text-sm text-gray-600">
            From: <span className="font-mono">{getCurrentUserId()}</span>
          </p>
          <ScanField
            label="2. Scan receiver's badge"
            placeholder="tech-mike"
            onScan={(v) => void onBadge(v)}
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
          Transfer another
        </button>
      ) : null}
    </TechWorkflowShell>
  );
}
