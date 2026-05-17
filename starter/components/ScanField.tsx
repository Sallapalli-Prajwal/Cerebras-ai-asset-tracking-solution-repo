"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  decodeBarcodeFromFile,
  parseTextPaste,
} from "@/lib/decode-barcode-file";
import { ScanInput, type ScanInputHandle } from "@/components/ScanInput";
import { CameraScanner } from "@/components/CameraScanner";

type Props = {
  label: string;
  placeholder?: string;
  onScan: (value: string) => void;
  disabled?: boolean;
  keepCameraOpen?: boolean;
  hint?: string;
};

function fileFromClipboardItem(item: DataTransferItem): File | null {
  if (!item.type.startsWith("image/")) return null;
  return item.getAsFile();
}

export function ScanField({
  label,
  placeholder,
  onScan,
  disabled,
  keepCameraOpen = false,
  hint,
}: Props) {
  const [cameraOn, setCameraOn] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<ScanInputHandle>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const clearPreview = useCallback(() => {
    setPreviewUrl((url) => {
      if (url) URL.revokeObjectURL(url);
      return null;
    });
  }, []);

  const applyScan = useCallback(
    (value: string) => {
      const v = value.trim();
      if (!v) return;
      clearPreview();
      setUploadError(null);
      inputRef.current?.submitValue(v);
      if (!keepCameraOpen) {
        setCameraOn(false);
      }
    },
    [clearPreview, keepCameraOpen],
  );

  const decodeImageFile = useCallback(
    async (file: File | Blob) => {
      if (disabled) return;
      setCameraOn(false);
      setUploadError(null);
      setUploading(true);

      const preview = URL.createObjectURL(file);
      setPreviewUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return preview;
      });

      try {
        const text = await decodeBarcodeFromFile(file);
        applyScan(text);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Could not read barcode");
      } finally {
        setUploading(false);
      }
    },
    [applyScan, disabled],
  );

  const tryTextFromClipboard = useCallback(
    (text: string): boolean => {
      const parsed = parseTextPaste(text);
      if (parsed) {
        applyScan(parsed);
        return true;
      }
      return false;
    },
    [applyScan],
  );

  const onCameraScan = useCallback(
    (value: string) => {
      setUploadError(null);
      applyScan(value);
    },
    [applyScan],
  );

  const onFileSelected = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      await decodeImageFile(file);
    },
    [decodeImageFile],
  );

  const pasteFromClipboard = useCallback(async () => {
    if (disabled || uploading) return;
    setCameraOn(false);
    setUploadError(null);

    try {
      if (navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes("text/plain")) {
            const blob = await item.getType("text/plain");
            const text = await blob.text();
            if (tryTextFromClipboard(text)) return;
          }
        }
        for (const item of items) {
          for (const type of item.types) {
            if (type.startsWith("image/")) {
              const blob = await item.getType(type);
              const file = new File([blob], "pasted-screenshot.png", { type });
              await decodeImageFile(file);
              return;
            }
          }
        }
        setUploadError(
          "Clipboard is empty. Copy a barcode image (Win+Shift+S) or copy the tag text (e.g. C0009025).",
        );
        return;
      }
    } catch {
      /* fall through */
    }

    sectionRef.current?.focus();
    setUploadError("Click this card, then Ctrl+V — paste the barcode image or copied tag text.");
  }, [decodeImageFile, disabled, tryTextFromClipboard, uploading]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || disabled) return;

    function onPaste(e: ClipboardEvent) {
      if (uploading) return;

      const plain = e.clipboardData?.getData("text/plain");
      if (plain && tryTextFromClipboard(plain)) {
        e.preventDefault();
        return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        const file = fileFromClipboardItem(item);
        if (file) {
          e.preventDefault();
          void decodeImageFile(file);
          return;
        }
      }
    }

    el.addEventListener("paste", onPaste);
    return () => el.removeEventListener("paste", onPaste);
  }, [decodeImageFile, disabled, tryTextFromClipboard, uploading]);

  useEffect(() => () => clearPreview(), [clearPreview]);

  return (
    <section
      ref={sectionRef}
      tabIndex={0}
      className="space-y-4 rounded-xl border-2 border-gray-200 bg-white p-4 outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      aria-label={`${label} — paste barcode image or tag text with Ctrl+V`}
    >
      <ScanInput
        ref={inputRef}
        label={label}
        placeholder={placeholder}
        hint={hint ?? "Type the code and tap Continue — fastest if scan fails."}
        onScan={onScan}
        disabled={disabled}
      />

      <div className="border-t border-gray-100 pt-3">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
          Or scan a barcode
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setCameraOn((v) => !v)}
            className="min-h-[48px] rounded-lg border-2 border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            {cameraOn ? "Hide camera" : "Use camera"}
          </button>
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => {
              setCameraOn(false);
              fileRef.current?.click();
            }}
            className="min-h-[48px] rounded-lg border-2 border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            {uploading ? "Reading…" : "Upload image"}
          </button>
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => void pasteFromClipboard()}
            className="min-h-[48px] rounded-lg border-2 border-blue-300 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-900 hover:bg-blue-100 disabled:opacity-50"
          >
            {uploading ? "Reading…" : "Paste screenshot"}
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Paste a <strong>close-up of the barcode</strong> (from /dev/barcodes), not a screenshot of
          this page. You can also copy the tag text (e.g. C0009025) and{" "}
          <kbd className="px-1 rounded bg-gray-100 border">Ctrl+V</kbd> here.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Upload barcode image"
          onChange={(e) => void onFileSelected(e)}
        />
      </div>

      {previewUrl && uploadError ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
          <p className="text-xs font-medium text-amber-900">We received this image:</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Pasted upload preview"
            className="max-h-40 rounded border border-amber-200 bg-white object-contain"
          />
          <p className="text-xs text-amber-800">
            If you don&apos;t see black barcode bars, paste the barcode file instead — or type the
            code above.
          </p>
        </div>
      ) : null}

      {uploadError ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3" role="alert">
          {uploadError}
        </p>
      ) : null}

      <CameraScanner active={cameraOn && !disabled} onScan={onCameraScan} />
    </section>
  );
}
