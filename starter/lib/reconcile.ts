import type { Asset, FacilitiesRecord, FinanceRecord } from "./types";
import { locationToRackString, normalizeRackLocation, racksMatch } from "./location";

export type ReconcileCategory =
  | "aligned"
  | "expected_gap"
  | "location_drift"
  | "ghost_facilities"
  | "finance_attention"
  | "orphan_finance";

export type ReconcileFinding = {
  asset_tag: string;
  category: ReconcileCategory;
  headline: string;
  detail: string;
  priority: number;
  ops?: { state: string; location: string; custodian: string };
  facilities?: { rack_location: string; last_observed: string } | null;
  finance?: { status: string; site: string; book_value_usd: number } | null;
};

export type ReconcileReport = {
  generated_at: string;
  summary: {
    total_assets: number;
    aligned: number;
    needs_attention: number;
    by_category: Record<ReconcileCategory, number>;
  };
  findings: ReconcileFinding[];
};

const CATEGORY_LABELS: Record<ReconcileCategory, string> = {
  aligned: "All clear",
  expected_gap: "Expected — different system scope",
  location_drift: "Rack mismatch — investigate",
  ghost_facilities: "Ghost in facilities",
  finance_attention: "Finance needs review",
  orphan_finance: "Finance record with no ops asset",
};

const CATEGORY_PRIORITY: Record<ReconcileCategory, number> = {
  location_drift: 1,
  ghost_facilities: 2,
  finance_attention: 3,
  orphan_finance: 4,
  expected_gap: 5,
  aligned: 6,
};

export function categoryLabel(cat: ReconcileCategory): string {
  return CATEGORY_LABELS[cat];
}

function expectedNoFacilities(state: Asset["state"]): boolean {
  return state !== "in_service";
}

function expectedFinanceGap(state: Asset["state"], fin: FinanceRecord | undefined): boolean {
  if (!fin) return state === "unreceived";
  if (state === "disposed" && fin.status === "retired") return true;
  if (state === "received" && fin.status === "pending_receipt") return true;
  if (state === "stored" || state === "rma_pending") return true;
  return false;
}

export function buildReconcileReport(
  assets: Asset[],
  facilities: FacilitiesRecord[],
  finance: FinanceRecord[],
): ReconcileReport {
  const facByTag = new Map(facilities.map((f) => [f.tagged_id, f]));
  const finByTag = new Map(finance.map((f) => [f.tag, f]));
  const opsByTag = new Map(assets.map((a) => [a.asset_tag, a]));
  const findings: ReconcileFinding[] = [];
  const seenTags = new Set<string>();

  for (const asset of assets) {
    seenTags.add(asset.asset_tag);
    const fac = facByTag.get(asset.asset_tag);
    const fin = finByTag.get(asset.asset_tag);
    const opsLoc = locationToRackString(asset.location);

    const base = {
      asset_tag: asset.asset_tag,
      ops: {
        state: asset.state,
        location: opsLoc,
        custodian: asset.custodian,
      },
      facilities: fac
        ? { rack_location: fac.rack_location, last_observed: fac.last_observed }
        : null,
      finance: fin
        ? { status: fin.status, site: fin.site, book_value_usd: fin.book_value_usd }
        : null,
    };

    if (asset.state === "in_service") {
      if (!fac) {
        findings.push({
          ...base,
          category: "location_drift",
          headline: "In service but missing from facilities",
          detail:
            "Operations shows this asset racked and in service, but facilities has no rack record. Something didn't sync on deploy.",
          priority: CATEGORY_PRIORITY.location_drift,
        });
        continue;
      }
      if (!racksMatch(asset.location, fac.rack_location)) {
        findings.push({
          ...base,
          category: "location_drift",
          headline: "Ops and facilities disagree on rack",
          detail: `Ops: ${opsLoc}. Facilities: ${normalizeRackLocation(fac.rack_location)}. Someone moved it without updating both systems.`,
          priority: CATEGORY_PRIORITY.location_drift,
        });
        continue;
      }
    } else if (fac) {
      findings.push({
        ...base,
        category: "ghost_facilities",
        headline:
          asset.state === "disposed"
            ? "Disposed in ops, still on the rack map"
            : "Facilities still shows a rack",
        detail:
          asset.state === "disposed"
            ? `Facilities still shows ${fac.rack_location}. Equipment may still be mounted or facilities wasn't updated.`
            : `Operations state is ${asset.state}, but facilities still lists ${fac.rack_location}. De-rack may not have propagated.`,
        priority: CATEGORY_PRIORITY.ghost_facilities,
      });
      continue;
    }

    if (fin) {
      if (asset.state === "disposed" && fin.status === "capitalized") {
        findings.push({
          ...base,
          category: "finance_attention",
          headline: "Disposed but still capitalized",
          detail:
            "Operations retired this asset, but finance still shows it on the books. Could be billing lag — or an asset that needs write-off.",
          priority: CATEGORY_PRIORITY.finance_attention,
        });
        continue;
      }
      if (
        asset.state === "in_service" &&
        fin.site &&
        asset.location.site &&
        fin.site !== asset.location.site
      ) {
        findings.push({
          ...base,
          category: "finance_attention",
          headline: "Site mismatch with finance",
          detail: `Ops site: ${asset.location.site}. Finance site: ${fin.site}. May indicate a transfer finance hasn't recorded.`,
          priority: CATEGORY_PRIORITY.finance_attention,
        });
        continue;
      }
    } else if (asset.state !== "unreceived" && asset.state !== "received") {
      findings.push({
        ...base,
        category: "finance_attention",
        headline: "No finance record",
        detail: "Operations tracks this asset but finance has no matching equipment row.",
        priority: CATEGORY_PRIORITY.finance_attention,
      });
      continue;
    }

    if (expectedNoFacilities(asset.state) && !fac && expectedFinanceGap(asset.state, fin)) {
      findings.push({
        ...base,
        category: "expected_gap",
        headline: "Looks right for this lifecycle stage",
        detail:
          asset.state === "stored"
            ? "Stored assets don't appear in facilities rack maps — that's normal."
            : asset.state === "received"
              ? "Receiving dock assets aren't racked yet — facilities won't list them."
              : asset.state === "rma_pending"
                ? "RMA staging isn't tracked in facilities — expected."
                : "Systems track different scopes here; no action needed.",
        priority: CATEGORY_PRIORITY.expected_gap,
      });
      continue;
    }

    findings.push({
      ...base,
      category: "aligned",
      headline: "Systems agree",
      detail: "No mismatches worth escalating this week.",
      priority: CATEGORY_PRIORITY.aligned,
    });
  }

  for (const fac of facilities) {
    if (seenTags.has(fac.tagged_id)) continue;
    const fin = finByTag.get(fac.tagged_id);
    findings.push({
      asset_tag: fac.tagged_id,
      category: "ghost_facilities",
      headline: "Orphan rack record",
      detail: `Facilities lists ${fac.rack_location}, but operations has no asset with this tag. Possible retired tag or data entry error.`,
      priority: CATEGORY_PRIORITY.ghost_facilities,
      facilities: { rack_location: fac.rack_location, last_observed: fac.last_observed },
      finance: fin
        ? { status: fin.status, site: fin.site, book_value_usd: fin.book_value_usd }
        : null,
    });
  }

  for (const fin of finance) {
    if (opsByTag.has(fin.tag)) continue;
    findings.push({
      asset_tag: fin.tag,
      category: "orphan_finance",
      headline: "Finance record, no ops asset",
      detail: `Finance shows ${fin.status} at ${fin.site} (${fin.book_value_usd.toLocaleString()} USD) but operations has no matching tag.`,
      priority: CATEGORY_PRIORITY.orphan_finance,
      finance: {
        status: fin.status,
        site: fin.site,
        book_value_usd: fin.book_value_usd,
      },
    });
  }

  findings.sort((a, b) => a.priority - b.priority || a.asset_tag.localeCompare(b.asset_tag));

  const by_category = {} as Record<ReconcileCategory, number>;
  for (const cat of Object.keys(CATEGORY_LABELS) as ReconcileCategory[]) {
    by_category[cat] = findings.filter((f) => f.category === cat).length;
  }

  const needs_attention = findings.filter(
    (f) => f.category !== "aligned" && f.category !== "expected_gap",
  ).length;

  return {
    generated_at: new Date().toISOString(),
    summary: {
      total_assets: assets.length,
      aligned: by_category.aligned,
      needs_attention,
      by_category,
    },
    findings,
  };
}
