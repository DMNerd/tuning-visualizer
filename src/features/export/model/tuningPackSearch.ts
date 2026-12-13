import type { TFunction } from "i18next";
import i18n from "@shared/i18n";
import { isPlainObject } from "@shared/lib/object";

export interface NormalizedPack<P = Record<string, unknown>> {
  raw: P;
  rawName: string;
  displayName: string;
  edo: number | null;
  metaSystemId: string | null;
  strings: unknown[];
  stringsCount: number;
  stringPreview: string;
}

export interface PackMatchesQueryArgs {
  normalizedPack: NormalizedPack<object> | null | undefined;
  systemLabel?: string;
  normalizedQuery?: string;
  formattedStringsCount?: string;
}

export function buildStringPreview(strings: unknown = []): string {
  if (!Array.isArray(strings)) return "";

  return strings
    .map((string: unknown) =>
      isPlainObject(string) ? string.note || string.label || "" : "",
    )
    .filter(Boolean)
    .map(String)
    .join(" · ");
}

export function normalizePack<P>(
  pack: P,
  t: TFunction = i18n.t,
): NormalizedPack<P & Record<string, unknown>> | null {
  if (!isPlainObject(pack)) return null;
  const system = isPlainObject(pack.system) ? pack.system : undefined;
  const meta = isPlainObject(pack.meta) ? pack.meta : undefined;
  const tuning = isPlainObject(pack.tuning) ? pack.tuning : undefined;
  const edo = Number(system?.edo);
  const metaSystemId =
    typeof meta?.systemId === "string" ? meta.systemId : null;
  const rawName = typeof pack?.name === "string" ? pack.name : "";
  const displayName = rawName.trim().length
    ? rawName
    : t("manager.untitledPack");
  const strings: unknown[] = Array.isArray(tuning?.strings)
    ? tuning.strings
    : [];
  const stringsCount = strings.length;
  const stringPreview = buildStringPreview(strings);
  return {
    raw: pack,
    rawName,
    displayName,
    edo: Number.isFinite(edo) ? edo : null,
    metaSystemId,
    strings,
    stringsCount,
    stringPreview,
  };
}

export function formatStringsCount(
  stringsCount: number | null | undefined,
  t: TFunction = i18n.t,
): string {
  if (
    typeof stringsCount !== "number" ||
    !Number.isFinite(stringsCount) ||
    stringsCount <= 0
  ) {
    return t("manager.unknownStringCount");
  }
  return t("instrument.stringCount", { count: stringsCount });
}

export function packMatchesQuery({
  normalizedPack,
  systemLabel,
  normalizedQuery,
  formattedStringsCount,
}: PackMatchesQueryArgs): boolean {
  const searchString =
    typeof normalizedQuery === "string" ? normalizedQuery : "";
  const countLabel =
    formattedStringsCount ?? formatStringsCount(normalizedPack?.stringsCount);

  if (searchString.length === 0) return true;

  return [
    normalizedPack?.displayName,
    normalizedPack?.rawName,
    String(normalizedPack?.stringsCount ?? ""),
    countLabel,
    systemLabel,
    normalizedPack?.stringPreview,
  ].some(
    (value) =>
      typeof value === "string" && value.toLowerCase().includes(searchString),
  );
}
