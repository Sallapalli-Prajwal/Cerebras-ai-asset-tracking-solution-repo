"use client";

import { useCallback, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { getCurrentUserId } from "@/lib/auth";
import { formatApiError } from "@/lib/errors";
import { parseLocationScan, isAssetTag } from "@/lib/location";
import type { Asset, AssetClass } from "@/lib/types";
import { TechWorkflowShell } from "@/components/TechWorkflowShell";
import { ScanField } from "@/components/ScanField";
import { AssetPreview } from "@/components/AssetPreview";
import { ErrorBanner, SuccessBanner } from "@/components/StatusMessage";

type Step = "tag" | "serial" | "location" | "done";

const DEFAULT_CLASS: AssetClass = "instrument";

export default function TechReceivePage() {
  const [step, setStep] = useState<Step>("tag");
  const [tag, setTag] = useState("");
  const [serial, setSerial] = useState("");
  const [locationRaw, setLocationRaw] = useState("");
  const [asset, setAsset] = useState<Asset | null>(null);
  const [error, setError] = useState<ReturnType<typeof formatApiError> | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = useCallback(() => {
    setStep("tag");
    setTag("");
    setSerial("");
    setLocationRaw("");
    setAsset(null);
    setError(null);
    setSuccess(null);
  }, []);

  const onTag = useCallback((value: string) => {
    setError(null);
    setSuccess(null);
    if (!isAssetTag(value)) {
      setError(formatApiError(new ApiError(400, "invalid_tag_format", "Invalid tag")));
      return;
    }
    setTag(value);
    setStep("serial");
  }, []);

  const onSerial = useCallback((value: string) => {
    setError(null);
    setSerial(value.trim());
    setStep("location");
  }, []);

  const commitReceive = useCallback(
    async (locRaw: string) => {
      const loc = parseLocationScan(locRaw);
      if (!loc) {
        setError({
          title: "Location not recognized",
          message: "Scan a location like Lab-Building-A/Receiving/DOCK-2",
          action: "Use the full slash-separated label.",
        });
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const result = await api.scans.receive({
          asset_tag: tag,
          serial,
          model: "Genomics Sequencer 2000",
          manufacturer: "BioSystems Inc",
          asset_class: DEFAULT_CLASS,
          location: loc,
          user_id: getCurrentUserId(),
          scan_payload: locRaw,
        });
        setAsset(result);
        setSuccess(
          result.state === "received"
            ? `Received ${result.asset_tag}`
            : `Tag ${result.asset_tag} already received — no duplicate created`,
        );
        setStep("done");
      } catch (e) {
        setError(formatApiError(e));
      } finally {
        setBusy(false);
      }
    },
    [tag, serial],
  );

  const onLocation = useCallback(
    (value: string) => {
      setLocationRaw(value);
      void commitReceive(value);
    },
    [commitReceive],
  );

  const stepNum = step === "tag" ? 1 : step === "serial" ? 2 : step === "location" ? 3 : 3;

  return (
    <TechWorkflowShell
      title="Receive"
      subtitle="Dock intake — scan tag, serial, then where it's going."
      step={stepNum}
      totalSteps={3}
    >
      {success ? (
        <SuccessBanner title={success} message="Ready for the next box — scan another tag." />
      ) : null}
      {error ? <ErrorBanner error={error} onDismiss={() => setError(null)} /> : null}

      {step === "tag" && (
        <>
          <p className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-lg p-3">
            Asset tags must look like <span className="font-mono font-semibold">C0009001</span>{" "}
            (letter C + 7 digits). Custom codes like <span className="font-mono">hq1729</span> work
            as a <strong>serial</strong> in step 2, not as a tag.
          </p>
          <ScanField
            label="1. Scan asset tag"
            placeholder="C0009001"
            onScan={onTag}
            disabled={busy}
            keepCameraOpen
          />
        </>
      )}

      {step === "serial" && (
        <>
          <p className="text-sm font-mono text-gray-700">Tag: {tag}</p>
          <ScanField
            label="2. Scan serial number"
            placeholder="SN-DEMO-1"
            onScan={onSerial}
            disabled={busy}
          />
        </>
      )}

      {step === "location" && (
        <>
          <p className="text-sm text-gray-700">
            Tag <span className="font-mono">{tag}</span> · Serial{" "}
            <span className="font-mono">{serial}</span>
          </p>
          <ScanField
            label="3. Scan receiving location"
            placeholder="Lab-Building-A/Receiving/DOCK-2"
            onScan={onLocation}
            disabled={busy}
          />
        </>
      )}

      {asset && step === "done" ? <AssetPreview asset={asset} /> : null}

      {step === "done" ? (
        <button
          type="button"
          onClick={reset}
          className="w-full min-h-[48px] rounded-lg bg-blue-600 text-white font-semibold text-lg hover:bg-blue-700"
        >
          Receive another
        </button>
      ) : null}
    </TechWorkflowShell>
  );
}
