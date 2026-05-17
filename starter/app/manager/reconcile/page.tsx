"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { ReconcileCategory, ReconcileReport } from "@/lib/reconcile";
import { categoryLabel } from "@/lib/reconcile";

const ACTION_CATEGORIES: ReconcileCategory[] = [
  "location_drift",
  "ghost_facilities",
  "finance_attention",
  "orphan_finance",
];

const CATEGORY_STYLES: Record<ReconcileCategory, string> = {
  aligned: "border-gray-200 bg-gray-50",
  expected_gap: "border-slate-200 bg-slate-50",
  location_drift: "border-red-300 bg-red-50",
  ghost_facilities: "border-orange-300 bg-orange-50",
  finance_attention: "border-amber-300 bg-amber-50",
  orphan_finance: "border-purple-300 bg-purple-50",
};

export default function ManagerReconcilePage() {
  const [report, setReport] = useState<ReconcileReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"action" | "all">("action");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/reconcile");
      if (!res.ok) throw new Error("Could not load reconciliation report");
      setReport((await res.json()) as ReconcileReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const findings = useMemo(() => {
    if (!report) return [];
    if (filter === "all") return report.findings;
    return report.findings.filter((f) => ACTION_CATEGORIES.includes(f.category));
  }, [report, filter]);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Link href="/manager" className="text-sm text-blue-700 hover:underline">
          ← Asset register
        </Link>
        <h1 className="text-2xl font-bold mt-2">Monday reconciliation</h1>
        <p className="text-gray-600 mt-1 text-sm max-w-2xl">
          Operations, facilities, and finance each see part of the truth. This report sorts
          disagreements into buckets so you know what needs a walk-through vs. what is normal.
        </p>
      </div>

      {loading ? (
        <p className="text-gray-500 py-12 text-center">Pulling all three systems…</p>
      ) : error ? (
        <p className="text-red-700 bg-red-50 border border-red-200 rounded p-4">{error}</p>
      ) : report ? (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            <SummaryCard
              label="Needs your attention"
              value={report.summary.needs_attention}
              highlight
            />
            <SummaryCard label="All clear" value={report.summary.aligned} />
            <SummaryCard
              label="Expected gaps"
              value={report.summary.by_category.expected_gap}
            />
          </div>

          <div className="flex gap-2">
            <FilterButton active={filter === "action"} onClick={() => setFilter("action")}>
              Show action items ({report.summary.needs_attention})
            </FilterButton>
            <FilterButton active={filter === "all"} onClick={() => setFilter("all")}>
              Show everything
            </FilterButton>
          </div>

          {findings.length === 0 ? (
            <p className="text-center py-12 text-gray-600 border rounded-lg bg-green-50 border-green-200">
              Nothing flagged for action — systems look aligned for this filter.
            </p>
          ) : (
            <ul className="space-y-3">
              {findings.map((f) => (
                <li
                  key={`${f.asset_tag}-${f.category}`}
                  className={`rounded-lg border-2 p-4 ${CATEGORY_STYLES[f.category]}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium uppercase tracking-wide text-gray-600">
                        {categoryLabel(f.category)}
                      </span>
                      <h3 className="font-semibold text-lg mt-0.5">
                        <Link
                          href={`/manager/assets/${f.asset_tag}`}
                          className="font-mono text-blue-800 hover:underline"
                        >
                          {f.asset_tag}
                        </Link>
                        {" — "}
                        {f.headline}
                      </h3>
                    </div>
                  </div>
                  <p className="text-sm mt-2 text-gray-800">{f.detail}</p>
                  {(f.ops || f.facilities || f.finance) && (
                    <dl className="mt-3 grid sm:grid-cols-3 gap-2 text-xs font-mono text-gray-600">
                      {f.ops ? (
                        <div>
                          <dt className="text-gray-500 font-sans">Ops</dt>
                          <dd>
                            {f.ops.state} @ {f.ops.location}
                          </dd>
                        </div>
                      ) : null}
                      {f.facilities ? (
                        <div>
                          <dt className="text-gray-500 font-sans">Facilities</dt>
                          <dd>{f.facilities.rack_location}</dd>
                        </div>
                      ) : null}
                      {f.finance ? (
                        <div>
                          <dt className="text-gray-500 font-sans">Finance</dt>
                          <dd>
                            {f.finance.status} · {f.finance.site}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  )}
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs text-gray-500">
            Generated {new Date(report.generated_at).toLocaleString()} ·{" "}
            {report.summary.total_assets} ops assets
          </p>
        </>
      ) : null}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-4 ${highlight ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-white"}`}
    >
      <p className={`text-sm ${highlight ? "text-gray-300" : "text-gray-600"}`}>{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  );
}

function FilterButton({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[44px] px-4 rounded-lg text-sm font-medium border ${
        active ? "bg-gray-900 text-white border-gray-900" : "bg-white border-gray-300"
      }`}
    >
      {children}
    </button>
  );
}