import { useMemo, useRef } from "react";
import Fuse from "fuse.js";
import { isReadonlyArray } from "@shared/lib/isReadonlyArray";

export type FilterTerms = string | readonly unknown[];

export interface FilteredOptionsParams<T> {
  options?: readonly T[] | null;
  inputValue?: string | null;
  isFiltering?: boolean;
  getQuery?: (value: string) => string;
  getFilterTerms?: (option: T) => FilterTerms;
  getOptionIdentity?: (option: T, index: number) => unknown;
  optionsVersion?: unknown;
}

export interface FilteredOptions<T> {
  filteredOptions: readonly T[];
  normalizedQuery: string;
}

interface IndexedOption<T> {
  option: T;
  terms: string[];
}

interface TermCacheEntry<T> {
  source: T;
  terms: string[];
}

const isObjectIdentity = (identity: unknown): identity is object =>
  Boolean(identity) && typeof identity === "object";

function normalizeText(value: unknown): string {
  if (typeof value !== "string") {
    if (value == null) return "";
    const { toString } = value as { toString?: unknown };
    if (typeof toString === "function") {
      return normalizeText(toString.call(value));
    }
    return "";
  }

  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function expandTerms(terms: readonly unknown[]) {
  const normalized = new Set<string>();
  terms.forEach((term) => {
    if (typeof term !== "string") return;
    const trimmed = term.trim();
    if (!trimmed) return;
    normalized.add(trimmed);
    normalized.add(
      trimmed
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, ""),
    );
  });
  return Array.from(normalized);
}

function defaultGetFilterTerms(option: unknown): string[] {
  if (typeof option === "string") {
    return [option];
  }

  if (option && typeof option === "object") {
    const { label, name, value } = option as {
      label?: unknown;
      name?: unknown;
      value?: unknown;
    };
    return [label, name, value].filter(
      (term): term is string => typeof term === "string",
    );
  }

  return [];
}

function defaultNormalize(value: unknown) {
  return normalizeText(value);
}

function defaultGetOptionIdentity(option: unknown, index: number): unknown {
  if (option && typeof option === "object") {
    return option;
  }

  // oxlint-disable-next-line typescript/no-base-to-string -- non-object options are primitives here
  return `${typeof option}:${String(option ?? "")}:${index}`;
}

export default function useFilteredOptions<T>({
  options,
  inputValue,
  isFiltering,
  getQuery = defaultNormalize,
  getFilterTerms = defaultGetFilterTerms,
  getOptionIdentity = defaultGetOptionIdentity,
  optionsVersion,
}: FilteredOptionsParams<T> = {}): FilteredOptions<T> {
  const normalizedQuery = useMemo(() => {
    if (!isFiltering) return "";
    return getQuery(inputValue ?? "");
  }, [getQuery, inputValue, isFiltering]);

  const termCacheRef = useRef({
    weak: new WeakMap<object, TermCacheEntry<T>>(),
    strong: new Map<unknown, TermCacheEntry<T>>(),
  });

  const indexedOptions = useMemo((): IndexedOption<T>[] => {
    if (!isReadonlyArray<T>(options)) return [];
    // oxlint-disable-next-line typescript/no-meaningless-void-operator -- marks optionsVersion as a memo dependency
    void optionsVersion;

    const weakCache = termCacheRef.current.weak;
    const strongCache = termCacheRef.current.strong;

    // oxlint-disable-next-line react/refs -- a mutable cache that outlives renders
    return options.map((option, index) => {
      const identity = getOptionIdentity(option, index);
      const isObject = isObjectIdentity(identity);
      const cached = isObject
        ? weakCache.get(identity)
        : strongCache.get(identity);

      if (cached && cached.source === option) {
        return {
          option,
          terms: cached.terms,
        };
      }

      const terms = getFilterTerms(option);
      const list: readonly unknown[] = Array.isArray(terms) ? terms : [terms];
      const expandedTerms = expandTerms(
        list.filter((term) => typeof term === "string"),
      );

      const entry = { source: option, terms: expandedTerms };
      if (isObject) weakCache.set(identity, entry);
      else strongCache.set(identity, entry);

      return {
        option,
        terms: expandedTerms,
      };
    });
  }, [options, getFilterTerms, getOptionIdentity, optionsVersion]);

  const fuse = useMemo(() => {
    if (!indexedOptions.length) return null;

    return new Fuse(indexedOptions, {
      keys: ["terms"],
      threshold: 0.35,
      ignoreLocation: true,
      isCaseSensitive: false,
      includeScore: false,
      shouldSort: true,
      minMatchCharLength: 1,
      distance: 100,
    });
  }, [indexedOptions]);

  const filteredOptions = useMemo(() => {
    if (!isReadonlyArray<T>(options)) {
      return [];
    }

    if (!isFiltering) {
      return options;
    }

    if (!normalizedQuery) {
      return options;
    }

    if (!fuse) {
      return [];
    }

    return fuse.search(normalizedQuery).map((result) => result.item.option);
  }, [options, fuse, normalizedQuery, isFiltering]);

  return { filteredOptions, normalizedQuery };
}
