import { ApiError } from "./api-client";
import type { AssetState } from "./types";

export type UserFacingError = {
  title: string;
  message: string;
  action?: string;
};

export function formatApiError(err: unknown, context?: { state?: AssetState }): UserFacingError {
  if (!(err instanceof ApiError)) {
    if (err instanceof Error && err.message.includes("fetch")) {
      return {
        title: "Can't reach the server",
        message: "Check your connection and try again.",
        action: "Scan again when you're back online.",
      };
    }
    return {
      title: "Something went wrong",
      message: err instanceof Error ? err.message : "Unknown error",
      action: "Try scanning again.",
    };
  }

  const details = err.details ?? {};

  switch (err.code) {
    case "and_match_failed": {
      const existing = details.existing_serial as string | undefined;
      return {
        title: "Serial doesn't match this tag",
        message: existing
          ? `Tag is already tied to serial ${existing}. You scanned a different serial.`
          : "This asset tag is registered to a different serial number.",
        action: "Compare the label on the box. If the tag is wrong, use the correct tag.",
      };
    }
    case "invalid_transition":
      return {
        title: "Wrong step for this asset",
        message: context?.state
          ? `Asset is currently ${context.state.replace("_", " ")}. This scan isn't allowed.`
          : (err.message || "This scan isn't allowed in the asset's current state."),
        action: "Check the asset state on screen, then pick the right workflow.",
      };
    case "incomplete_deploy_location":
      return {
        title: "Location missing rack or RU",
        message: "Deploy needs site, room, rack, and rack unit (RU).",
        action: "Scan the full rack label, e.g. Lab-Building-A/Bay-12/Aisle-3/B-04/U18",
      };
    case "unknown_asset":
      return {
        title: "Tag not in the system",
        message: `No asset found for this tag.`,
        action: "For new equipment, use Receive. Otherwise double-check the tag.",
      };
    case "invalid_tag_format":
      return {
        title: "Tag format invalid",
        message: "Asset tags look like C0001234 (C plus seven digits).",
        action: "Rescan the barcode on the asset label.",
      };
    case "same_custodian":
      return {
        title: "Already yours",
        message: "This asset is already assigned to the receiving person.",
        action: "Scan a different badge if you're handing off to someone else.",
      };
    case "invalid_location":
      return {
        title: "Location not recognized",
        message: err.message || "The location scan couldn't be parsed.",
        action: "Scan a location barcode in Site/Room/Row/Rack/RU format.",
      };
    default:
      return {
        title: "Scan failed",
        message: err.message,
        action: "Fix the issue above, then scan again — focus stays in the input.",
      };
  }
}
