"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

const ASSET_BARCODES = [
  { code: "C0000109", note: "Disposed in ops, ghost in facilities + finance drift" },
  { code: "C0000108", note: "RMA pending — facilities still shows rack" },
  { code: "C0000110", note: "Rack drift: ops U18 vs facilities U16" },
  { code: "C0000199", note: "Orphan in facilities (no ops asset)" },
  { code: "C0000113", note: "Finance orphan (pending_receipt, no ops)" },
  { code: "C0009001", note: "Happy-path demo tag (after receive)" },
];

/** Example serial barcode — use on receive step 2, not step 1 */
const SERIAL_BARCODES = [{ code: "hq1729", note: "Example serial (step 2 of receive)" }];

const LOCATION_BARCODES = [
  { code: "Lab-Building-A/Receiving/DOCK-2", note: "Receive dock" },
  { code: "Lab-Building-A/Storage-1/SHELF-3", note: "Storage" },
  { code: "Lab-Building-A/Bay-12/Aisle-3/B-04/U18", note: "Deploy rack + RU" },
  { code: "Lab-Building-B/Computing-1/Aisle-1/C-12/U20", note: "Building B rack" },
];

function BarcodeCard({ code, note }: { code: string; note: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    try {
      JsBarcode(svgRef.current, code, {
        format: "CODE128",
        width: 2,
        height: 80,
        displayValue: true,
        fontSize: 14,
        margin: 8,
      });
    } catch {
      /* invalid for CODE128 — still show label */
    }
  }, [code]);

  return (
    <li className="border rounded-lg p-4 bg-white print:break-inside-avoid">
      <svg ref={svgRef} className="max-w-full" />
      <p className="text-xs text-gray-500 mt-2">{note}</p>
    </li>
  );
}

export default function DevBarcodesPage() {
  return (
    <div className="space-y-8 max-w-3xl print:max-w-none">
      <div>
        <h1 className="text-2xl font-bold">Test barcodes</h1>
        <p className="text-gray-600 text-sm mt-1">
          Print this page (Ctrl+P) or scan from screen. Code 128 — works with handheld scanners
          and the in-app camera.
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className="mt-4 min-h-[44px] px-4 rounded-lg border font-medium print:hidden"
        >
          Print sheet
        </button>
      </div>

      <section>
        <h2 className="font-semibold text-lg mb-3">Assets</h2>
        <ul className="grid sm:grid-cols-2 gap-4">
          {ASSET_BARCODES.map((b) => (
            <BarcodeCard key={b.code} {...b} />
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-semibold text-lg mb-3">Serials (receive step 2)</h2>
        <ul className="grid sm:grid-cols-2 gap-4">
          {SERIAL_BARCODES.map((b) => (
            <BarcodeCard key={b.code} {...b} />
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-semibold text-lg mb-3">Locations</h2>
        <ul className="grid gap-4">
          {LOCATION_BARCODES.map((b) => (
            <BarcodeCard key={b.code} {...b} />
          ))}
        </ul>
      </section>
    </div>
  );
}
