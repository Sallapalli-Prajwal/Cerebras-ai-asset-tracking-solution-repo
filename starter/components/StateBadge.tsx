import type { AssetState } from "@/lib/types";
import { stateColorClass, stateLabel } from "@/lib/format";

export function StateBadge({ state }: { state: AssetState }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${stateColorClass(state)}`}
    >
      {stateLabel(state)}
    </span>
  );
}
