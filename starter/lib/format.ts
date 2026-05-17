import type { AssetState, EventType } from "./types";
import { formatLocation } from "./location";
import type { Location } from "./types";

const STATE_LABELS: Record<AssetState, string> = {
  unreceived: "Unreceived",
  received: "Received",
  stored: "In storage",
  in_service: "In service",
  rma_pending: "RMA pending",
  disposed: "Disposed",
};

const STATE_COLORS: Record<AssetState, string> = {
  unreceived: "bg-gray-100 text-gray-800",
  received: "bg-blue-100 text-blue-800",
  stored: "bg-amber-100 text-amber-900",
  in_service: "bg-green-100 text-green-800",
  rma_pending: "bg-orange-100 text-orange-900",
  disposed: "bg-red-100 text-red-800",
};

const EVENT_LABELS: Record<EventType, string> = {
  receive: "Received",
  store: "Stored",
  deploy: "Deployed",
  rma_open: "RMA opened",
  rma_receive_back: "Returned from RMA",
  dispose: "Disposed",
  duplicate_receive: "Duplicate receive",
  transfer_custody: "Custody transfer",
};

export function stateLabel(state: AssetState): string {
  return STATE_LABELS[state] ?? state;
}

export function stateColorClass(state: AssetState): string {
  return STATE_COLORS[state] ?? "bg-gray-100 text-gray-800";
}

export function eventLabel(type: EventType): string {
  return EVENT_LABELS[type] ?? type;
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatLocationShort(loc: Location): string {
  const full = formatLocation(loc);
  return full.length > 48 ? `${full.slice(0, 45)}…` : full;
}

export function formatUsd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}
