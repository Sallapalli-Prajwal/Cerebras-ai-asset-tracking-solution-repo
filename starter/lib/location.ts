import type { Location } from "./types";

/** Parse a slash-delimited location barcode into a Location object. */
export function parseLocationScan(raw: string): Location | null {
  const parts = raw
    .trim()
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;

  const [site, room, row, rack, ru] = parts;
  return {
    site: site!,
    room: room ?? null,
    row: row ?? null,
    rack: rack ?? null,
    ru: ru ?? null,
  };
}

export function formatLocation(loc: Location): string {
  return [loc.site, loc.room, loc.row, loc.rack, loc.ru]
    .filter(Boolean)
    .join(" / ");
}

export function locationToRackString(loc: Location): string {
  return [loc.site, loc.room, loc.row, loc.rack, loc.ru]
    .filter(Boolean)
    .join("/");
}

export function normalizeRackLocation(rack: string): string {
  return rack
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean)
    .join("/");
}

export function racksMatch(opsLoc: Location, facRack: string): boolean {
  return normalizeRackLocation(locationToRackString(opsLoc)) === normalizeRackLocation(facRack);
}

export const ASSET_TAG_PATTERN = /^C\d{7}$/;

export function isAssetTag(value: string): boolean {
  return ASSET_TAG_PATTERN.test(value.trim());
}

export function isBadgeId(value: string): boolean {
  const v = value.trim();
  return v.startsWith("tech-") || v.startsWith("manager-");
}
