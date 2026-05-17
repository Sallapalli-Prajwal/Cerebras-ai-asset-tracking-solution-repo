import { describe, expect, it } from "vitest";
import { parseLocationScan, racksMatch } from "@/lib/location";

describe("parseLocationScan", () => {
  it("parses slash-separated locations", () => {
    const loc = parseLocationScan("Lab-Building-A/Bay-12/Aisle-3/B-04/U18");
    expect(loc).toEqual({
      site: "Lab-Building-A",
      room: "Bay-12",
      row: "Aisle-3",
      rack: "B-04",
      ru: "U18",
    });
  });

  it("returns null for too few segments", () => {
    expect(parseLocationScan("Lab-Building-A")).toBeNull();
  });
});

describe("racksMatch", () => {
  it("compares normalized rack strings", () => {
    expect(
      racksMatch(
        { site: "A", room: "B", row: "C", rack: "D", ru: "U1" },
        "A/B/C/D/U1",
      ),
    ).toBe(true);
  });
});
