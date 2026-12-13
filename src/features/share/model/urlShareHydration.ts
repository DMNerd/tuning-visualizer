import { matchesPack } from "@domain/presets/packIdentity";
import { isObjectLike } from "@shared/lib/object";
import { trimmedString } from "@shared/lib/strings";

export interface UrlSharePayloadLike {
  values?: unknown;
}

export type UrlShareNoticeState = "none" | "valid" | "invalid";

export type SharedPackPayload = {
  [key: string]: unknown;
  name: string;
  meta: Record<string, unknown> & { sharedViaUrl: true };
};

function hasAnyValues(payload: UrlSharePayloadLike | null | undefined) {
  return (
    isObjectLike(payload?.values) && Object.keys(payload.values).length > 0
  );
}

// Finds a local custom pack matching the shared meta.id or preset name.
export function findPackByReference<T>(
  customTunings: readonly T[] | null | undefined,
  { packId, presetName }: { packId?: string; presetName?: string },
): T | null {
  if (!Array.isArray(customTunings)) return null;
  const list: readonly T[] = customTunings;
  return (
    list.find((entry) =>
      matchesPack(entry, { id: packId, name: presetName }),
    ) ?? null
  );
}

// The pack to save locally from a shared link, tagged as URL-sourced.
export function buildSharedPackPayload(
  packPayload: object | null | undefined,
  presetName: string,
): SharedPackPayload {
  const pack = packPayload as
    | Readonly<Record<string, unknown>>
    | null
    | undefined;
  return {
    ...pack,
    name: trimmedString(pack?.name) || presetName,
    meta: {
      ...(isObjectLike(pack?.meta) ? pack.meta : {}),
      sharedViaUrl: true,
    },
  };
}

export function areShareDomainsHydrated({
  theoryHydrated = false,
  instrumentHydrated = false,
}: { theoryHydrated?: boolean; instrumentHydrated?: boolean } = {}): boolean {
  // URL-share hydration intentionally gates on theory + instrument only.
  // Display/metronome hydration is generic app bootstrap and not share-critical.
  return Boolean(theoryHydrated) && Boolean(instrumentHydrated);
}

export function shouldApplyUrlHydration({
  parsedOnce = false,
  appliedOnce = false,
  hydrationReady = false,
  payload = null,
}: {
  parsedOnce?: boolean;
  appliedOnce?: boolean;
  hydrationReady?: boolean;
  payload?: UrlSharePayloadLike | null;
} = {}): boolean {
  return (
    Boolean(parsedOnce) &&
    !appliedOnce &&
    Boolean(hydrationReady) &&
    hasAnyValues(payload)
  );
}

export function evaluateUrlShareNoticeState({
  hasSearch = false,
  payload = null,
}: {
  hasSearch?: boolean;
  payload?: UrlSharePayloadLike | null;
} = {}): UrlShareNoticeState {
  if (!hasSearch) return "none";
  return hasAnyValues(payload) ? "valid" : "invalid";
}

export function clearUrlSearchParams() {
  if (typeof window === "undefined" || !window.history?.replaceState) return;
  const current = new URL(window.location.href);
  if (!current.search) return;
  current.search = "";
  window.history.replaceState(window.history.state, "", current.toString());
}
