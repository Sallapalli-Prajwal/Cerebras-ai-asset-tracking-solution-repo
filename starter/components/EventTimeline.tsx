import type { Event } from "@/lib/types";
import { eventLabel, formatTimestamp } from "@/lib/format";
import { formatLocation } from "@/lib/location";

export function EventTimeline({ events }: { events: Event[] }) {
  if (events.length === 0) {
    return (
      <p className="text-gray-500 text-sm py-8 text-center">
        No scan history yet. Every custody and location change will show up here.
      </p>
    );
  }

  return (
    <ol className="space-y-4">
      {events.map((ev) => (
        <li key={ev.id} className="border-l-4 border-blue-500 pl-4 py-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-semibold">{eventLabel(ev.event_type)}</span>
            <span className="text-xs text-gray-500">{formatTimestamp(ev.timestamp)}</span>
          </div>
          <p className="text-sm text-gray-600 mt-0.5">
            {ev.from_state ? `${ev.from_state} → ${ev.to_state}` : ev.to_state}
            {" · "}
            {formatLocation(ev.to_location)}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            by {ev.user_id}
            {ev.event_type === "transfer_custody" ? " (custody handoff)" : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}
