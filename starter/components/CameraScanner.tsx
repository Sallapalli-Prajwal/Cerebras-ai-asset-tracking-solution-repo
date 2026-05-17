"use client";

import { Html5Qrcode } from "html5-qrcode";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { BARCODE_FORMATS, HTML5_QRCODE_CONFIG } from "@/lib/barcode-config";

type Props = {
  onScan: (value: string) => void;
  active: boolean;
};

const SCANNER_CONFIG = {
  fps: 12,
  qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
    const w = Math.min(viewfinderWidth * 0.85, 420);
    const h = Math.min(viewfinderHeight * 0.35, 140);
    return { width: w, height: h };
  },
  formatsToSupport: BARCODE_FORMATS,
};

export function CameraScanner({ onScan, active }: Props) {
  const regionId = useId().replace(/:/g, "");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ value: string; at: number } | null>(null);
  const onScanRef = useRef(onScan);
  const [error, setError] = useState<string | null>(null);
  const [lastDetected, setLastDetected] = useState<string | null>(null);

  onScanRef.current = onScan;

  const stop = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (!scanner) return;
    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
      scanner.clear();
    } catch {
      /* already stopped */
    }
  }, []);

  useEffect(() => {
    if (!active) {
      void stop();
      setLastDetected(null);
      return;
    }

    let cancelled = false;
    const scanner = new Html5Qrcode(regionId, HTML5_QRCODE_CONFIG);
    scannerRef.current = scanner;

    async function start() {
      try {
        setError(null);
        await scanner.start(
          { facingMode: "user" },
          SCANNER_CONFIG,
          (decoded) => {
            if (cancelled) return;
            const text = decoded.trim();
            if (!text) return;

            const now = Date.now();
            const prev = lastScanRef.current;
            if (prev && prev.value === text && now - prev.at < 1500) return;
            lastScanRef.current = { value: text, at: now };

            setLastDetected(text);
            onScanRef.current(text);
          },
          () => {
            /* per-frame decode miss — normal */
          },
        );
      } catch {
        if (!cancelled) {
          setError(
            "Could not start the camera. Allow camera access, or type the code and press Enter.",
          );
        }
      }
    }

    void start();
    return () => {
      cancelled = true;
      void stop();
    };
  }, [active, regionId, stop]);

  if (!active) return null;

  return (
    <>
      {/* eslint-disable-next-line react/forbid-dom-props */}
      <section className="rounded-lg overflow-hidden border-2 border-gray-300 bg-black">
        <section id={regionId} className="w-full min-h-[240px]" />
        {error ? (
          <p className="p-3 text-sm text-red-700 bg-red-50">{error}</p>
        ) : (
          <section className="p-2 text-xs text-center bg-white space-y-1">
            <p className="text-gray-600">
              Hold the barcode steady in the box. For phone screens: max brightness, no glare.
            </p>
            {lastDetected ? (
              <p className="text-green-700 font-medium">Scanned: {lastDetected}</p>
            ) : (
              <p className="text-gray-400">Waiting for a read…</p>
            )}
          </section>
        )}
      </section>
    </>
  );
}
