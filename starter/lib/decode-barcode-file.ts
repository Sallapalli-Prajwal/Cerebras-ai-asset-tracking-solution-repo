import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from "@zxing/library";
import { Html5Qrcode } from "html5-qrcode";
import { HTML5_QRCODE_CONFIG } from "./barcode-config";

const SCRATCH_ID = "barcode-file-scratch-host";
const ASSET_TAG_RE = /C\d{7}/;

export function extractAssetTag(text: string): string | null {
  const m = text.trim().match(ASSET_TAG_RE);
  return m ? m[0] : null;
}

export function normalizeScanText(text: string): string {
  const trimmed = text.trim();
  const tag = extractAssetTag(trimmed);
  return tag ?? trimmed;
}

function ensureScratchHost(): HTMLElement {
  let el = document.getElementById(SCRATCH_ID);
  if (!el) {
    el = document.createElement("div");
    el.id = SCRATCH_ID;
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
  el.style.cssText =
    "position:fixed;left:-10000px;top:0;width:1200px;height:900px;opacity:0;pointer-events:none;overflow:hidden;";
  return el;
}

function loadImage(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not load image."));
    };
    img.src = url;
  });
}

function createReader(): MultiFormatReader {
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.CODE_93,
    BarcodeFormat.EAN_13,
    BarcodeFormat.QR_CODE,
  ]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  const reader = new MultiFormatReader();
  reader.setHints(hints);
  return reader;
}

function decodeImageData(imageData: ImageData): string | null {
  try {
    const reader = createReader();
    const lum = new RGBLuminanceSource(imageData.data, imageData.width, imageData.height);
    const result = reader.decode(new BinaryBitmap(new HybridBinarizer(lum)));
    return normalizeScanText(result.getText());
  } catch {
    return null;
  }
}

function toGrayscaleBinary(imageData: ImageData, threshold: number): ImageData {
  const out = new ImageData(imageData.width, imageData.height);
  for (let i = 0; i < imageData.data.length; i += 4) {
    const g =
      0.299 * imageData.data[i]! +
      0.587 * imageData.data[i + 1]! +
      0.114 * imageData.data[i + 2]!;
    const v = g > threshold ? 255 : 0;
    out.data[i] = v;
    out.data[i + 1] = v;
    out.data[i + 2] = v;
    out.data[i + 3] = 255;
  }
  return out;
}

function drawRegion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  outW: number,
  outH: number,
): ImageData {
  const canvas = ctx.canvas;
  canvas.width = outW;
  canvas.height = outH;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  return ctx.getImageData(0, 0, outW, outH);
}

type CropSpec = { x: number; y: number; w: number; h: number };

function cropSpecs(img: HTMLImageElement): CropSpec[] {
  const { width: W, height: H } = img;
  const specs: CropSpec[] = [{ x: 0, y: 0, w: W, h: H }];
  if (W > 400 && H > 300) {
    specs.push({ x: W * 0.1, y: H * 0.1, w: W * 0.8, h: H * 0.8 });
    specs.push({ x: W * 0.05, y: H * 0.35, w: W * 0.9, h: H * 0.55 });
    specs.push({ x: 0, y: H * 0.5, w: W, h: H * 0.5 });
  }
  return specs;
}

async function decodeWithZxingCanvas(file: File | Blob): Promise<string> {
  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas not available.");

  const scales = [1, 1.5, 2, 2.5];
  const thresholds = [110, 128, 145, 170];

  for (const crop of cropSpecs(img)) {
    for (const scale of scales) {
      const outW = Math.max(1, Math.round(crop.w * scale));
      const outH = Math.max(1, Math.round(crop.h * scale));
      if (outW > 2400 || outH > 2400) continue;

      const raw = drawRegion(ctx, img, crop.x, crop.y, crop.w, crop.h, outW, outH);
      const decoded = decodeImageData(raw);
      if (decoded) return decoded;

      for (const t of thresholds) {
        const bin = toGrayscaleBinary(raw, t);
        const fromBin = decodeImageData(bin);
        if (fromBin) return fromBin;
      }
    }
  }

  throw new Error("ZXing could not decode");
}

async function decodeWithBarcodeDetector(file: File | Blob): Promise<string> {
  const Detector = (
    globalThis as unknown as {
      BarcodeDetector?: new (opts?: { formats: string[] }) => {
        detect: (src: ImageBitmap) => Promise<Array<{ rawValue: string }>>;
      };
    }
  ).BarcodeDetector;

  if (!Detector) throw new Error("BarcodeDetector not supported");

  const detector = new Detector({
    formats: ["code_128", "code_39", "qr_code", "ean_13"],
  });
  const bitmap = await createImageBitmap(file);
  try {
    const results = await detector.detect(bitmap);
    for (const r of results) {
      if (r.rawValue?.trim()) return normalizeScanText(r.rawValue);
    }
    throw new Error("No barcode in image");
  } finally {
    bitmap.close();
  }
}

async function decodeWithHtml5Qrcode(file: File): Promise<string> {
  ensureScratchHost();
  const scanner = new Html5Qrcode(SCRATCH_ID, HTML5_QRCODE_CONFIG);
  try {
    const text = await scanner.scanFile(file, true);
    return normalizeScanText(text);
  } finally {
    try {
      scanner.clear();
    } catch {
      /* ignore */
    }
  }
}

/** Decode barcode from image file/blob. */
export async function decodeBarcodeFromFile(file: File | Blob): Promise<string> {
  const f = file instanceof File ? file : new File([file], "paste.png", { type: file.type || "image/png" });

  const attempts: Array<() => Promise<string>> = [
    () => decodeWithBarcodeDetector(f),
    () => decodeWithHtml5Qrcode(f),
    () => decodeWithZxingCanvas(f),
  ];

  for (const attempt of attempts) {
    try {
      const text = await attempt();
      if (text) return text;
    } catch {
      /* try next */
    }
  }

  throw new Error(
    "No barcode found in this image. Paste or upload a close-up of the barcode only (not the whole browser window). Or type the code and tap Continue.",
  );
}

/** If clipboard has plain text like C0009025, use it directly. */
export function parseTextPaste(text: string): string | null {
  const tag = extractAssetTag(text);
  if (tag) return tag;
  const trimmed = text.trim();
  if (/^C\d{7}$/.test(trimmed)) return trimmed;
  return null;
}
