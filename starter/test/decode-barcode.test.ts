import { describe, expect, it } from "vitest";
import { extractAssetTag, parseTextPaste } from "@/lib/decode-barcode-file";

describe("parseTextPaste", () => {
  it("extracts asset tag from plain text", () => {
    expect(parseTextPaste("C0009025")).toBe("C0009025");
  });

  it("extracts tag from longer pasted string", () => {
    expect(parseTextPaste("Tag: C0009025\nLocation: dock")).toBe("C0009025");
  });

  it("returns null for non-tag text", () => {
    expect(parseTextPaste("hq1729")).toBeNull();
  });
});

describe("extractAssetTag", () => {
  it("finds tag in decoded barcode text", () => {
    expect(extractAssetTag("C0009025\n")).toBe("C0009025");
  });
});
