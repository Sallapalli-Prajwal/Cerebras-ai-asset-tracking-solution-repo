import { describe, expect, it } from "vitest";
import { buildReconcileReport } from "@/lib/reconcile";
import type { Asset, FacilitiesRecord, FinanceRecord } from "@/lib/types";

const baseLoc = {
  site: "Lab-Building-A",
  room: "Bay-12",
  row: "Aisle-3",
  rack: "B-04",
  ru: "U18",
};

function asset(overrides: Partial<Asset> & Pick<Asset, "asset_tag">): Asset {
  return {
    serial: "SN-1",
    model: "Test",
    manufacturer: "Mfg",
    asset_class: "instrument",
    state: "in_service",
    location: baseLoc,
    custodian: "tech-jane",
    parent_asset_tag: null,
    procurement_note: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
    asset_tag: overrides.asset_tag,
  };
}

describe("buildReconcileReport", () => {
  it("flags location drift when rack strings differ", () => {
    const assets = [asset({ asset_tag: "C0000101" })];
    const facilities: FacilitiesRecord[] = [
      {
        space_id: "f1",
        tagged_id: "C0000101",
        rack_location: "Lab-Building-A/Bay-12/Aisle-3/B-04/U16",
        last_observed: "2026-05-01T00:00:00Z",
      },
    ];
    const finance: FinanceRecord[] = [
      {
        finance_id: "EQ-1",
        tag: "C0000101",
        site: "Lab-Building-A",
        book_value_usd: 1000,
        status: "capitalized",
        capitalized_on: "2025-01-01",
      },
    ];
    const report = buildReconcileReport(assets, facilities, finance);
    expect(report.findings.some((f) => f.category === "location_drift")).toBe(true);
  });

  it("marks aligned when in_service and racks match", () => {
    const assets = [asset({ asset_tag: "C0000102" })];
    const rack = "Lab-Building-A/Bay-12/Aisle-3/B-04/U18";
    const facilities: FacilitiesRecord[] = [
      {
        space_id: "f1",
        tagged_id: "C0000102",
        rack_location: rack,
        last_observed: "2026-05-01T00:00:00Z",
      },
    ];
    const finance: FinanceRecord[] = [
      {
        finance_id: "EQ-2",
        tag: "C0000102",
        site: "Lab-Building-A",
        book_value_usd: 1000,
        status: "capitalized",
        capitalized_on: "2025-01-01",
      },
    ];
    const report = buildReconcileReport(assets, facilities, finance);
    expect(report.findings[0]?.category).toBe("aligned");
  });

  it("detects disposed + still capitalized", () => {
    const assets = [
      asset({
        asset_tag: "C0000109",
        state: "disposed",
        location: { site: "Lab-Building-A", room: "Disposal", row: null, rack: "P1", ru: null },
      }),
    ];
    const finance: FinanceRecord[] = [
      {
        finance_id: "EQ-9",
        tag: "C0000109",
        site: "Lab-Building-A",
        book_value_usd: 500000,
        status: "capitalized",
        capitalized_on: "2024-01-01",
      },
    ];
    const report = buildReconcileReport(assets, [], finance);
    expect(report.findings.some((f) => f.category === "finance_attention")).toBe(true);
  });
});
