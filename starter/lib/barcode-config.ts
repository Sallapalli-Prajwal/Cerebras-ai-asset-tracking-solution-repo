import { Html5QrcodeSupportedFormats } from "html5-qrcode";

export const BARCODE_FORMATS = [
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.QR_CODE,
];

export const HTML5_QRCODE_CONFIG = {
  verbose: false,
  formatsToSupport: BARCODE_FORMATS,
} as const;
