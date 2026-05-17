"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import type { Asset, AssetState } from "@/lib/types";
import { StateBadge } from "@/components/StateBadge";
import { formatLocationShort } from "@/lib/format";

const PAGE_SIZE = 25;
const STATES: AssetState[] = [
  "received",
  "stored",
  "in_service",
  "rma_pending",
  "disposed",
];

export default function ManagerPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stateFilter, setStateFilter] = useState<string>("");
  const [siteFilter, setSiteFilter] = useState("");
  const [custodianFilter, setCustodianFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters: { state?: string; site?: string; custodian?: string } = {};
      if (stateFilter) filters.state = stateFilter;
      if (siteFilter) filters.site = siteFilter;
      if (custodianFilter) filters.custodian = custodianFilter;
      const list = await api.assets.list(filters);
      setAssets(list);
      setPage(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load assets");
    } finally {
      setLoading(false);
    }
  }, [stateFilter, siteFilter, custodianFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const sites = useMemo(
    () => [...new Set(assets.map((a) => a.location.site))].sort(),
    [assets],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.asset_tag.toLowerCase().includes(q) ||
        a.serial.toLowerCase().includes(q) ||
        a.model.toLowerCase().includes(q) ||
        a.custodian.toLowerCase().includes(q),
    );
  }, [assets, search]);

  const attention = useMemo(
    () =>
      filtered.filter((a) =>
        ["rma_pending", "disposed", "received"].includes(a.state),
      ).length,
    [filtered],
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const slice = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Asset register</h1>
          <p className="text-gray-600 text-sm mt-1">
            {loading
              ? "Loading…"
              : `${filtered.length} assets${attention ? ` · ${attention} need a glance` : ""}`}
          </p>
        </div>
        <Link
          href="/manager/reconcile"
          className="min-h-[44px] inline-flex items-center px-4 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800"
        >
          Monday reconciliation →
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="block text-sm">
          <span className="text-gray-600">State</span>
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="mt-1 w-full rounded border p-2 min-h-[44px]"
          >
            <option value="">All states</option>
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-gray-600">Site</span>
          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
            className="mt-1 w-full rounded border p-2 min-h-[44px]"
          >
            <option value="">All sites</option>
            {sites.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="text-gray-600">Search tag, serial, model, custodian</span>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="C0000101…"
            className="mt-1 w-full rounded border p-2 min-h-[44px]"
          />
        </label>
      </div>

      {error ? (
        <p className="text-red-700 bg-red-50 border border-red-200 rounded p-4">{error}</p>
      ) : null}

      {loading ? (
        <p className="text-gray-500 py-12 text-center">Loading assets…</p>
      ) : filtered.length === 0 ? (
        <p className="text-gray-500 py-12 text-center border rounded-lg bg-gray-50">
          No assets match these filters. Try clearing search or state.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left">
                <tr>
                  <th className="p-3 font-medium">Tag</th>
                  <th className="p-3 font-medium">State</th>
                  <th className="p-3 font-medium hidden md:table-cell">Model</th>
                  <th className="p-3 font-medium hidden lg:table-cell">Location</th>
                  <th className="p-3 font-medium hidden sm:table-cell">Custodian</th>
                </tr>
              </thead>
              <tbody>
                {slice.map((a) => (
                  <tr key={a.asset_tag} className="border-t hover:bg-gray-50">
                    <td className="p-3">
                      <Link
                        href={`/manager/assets/${a.asset_tag}`}
                        className="font-mono font-semibold text-blue-700 hover:underline"
                      >
                        {a.asset_tag}
                      </Link>
                    </td>
                    <td className="p-3">
                      <StateBadge state={a.state} />
                    </td>
                    <td className="p-3 hidden md:table-cell text-gray-600 truncate max-w-[200px]">
                      {a.model}
                    </td>
                    <td className="p-3 hidden lg:table-cell text-gray-600">
                      {formatLocationShort(a.location)}
                    </td>
                    <td className="p-3 hidden sm:table-cell text-gray-600">{a.custodian}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
              className="min-h-[44px] px-4 rounded border disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {page + 1} of {pageCount}
            </span>
            <button
              type="button"
              disabled={page >= pageCount - 1}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[44px] px-4 rounded border disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
