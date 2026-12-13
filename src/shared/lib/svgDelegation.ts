/**
 * Utilities for delegated SVG interaction handling.
 *
 * Usage pattern:
 * 1. Add `data-*` attributes on interactive SVG child nodes.
 * 2. Attach one shared handler on a parent `<g>` or `<svg>`.
 * 3. Resolve closest matching dataset-bearing element from `event.target`.
 * 4. Parse typed dataset values (e.g. number pitch classes) before dispatching.
 *
 * This keeps SVG trees lightweight and avoids per-node closure handlers.
 */

function toElement(target: EventTarget | null | undefined): Element | null {
  if (!target) return null;
  if (target instanceof Element) return target;
  const parent = (target as { parentElement?: unknown }).parentElement;
  if (parent instanceof Element) return parent;
  return null;
}

export function resolveClosestDatasetElement<E extends Element = SVGElement>(
  target: EventTarget | null | undefined,
  selector: string,
): E | null {
  const element = toElement(target);
  if (!element) return null;
  return element.closest<E>(selector);
}

export function parseDatasetNumber(
  element: Element | null | undefined,
  key: string,
): number | null {
  if (!element) return null;
  const { dataset } = element as Element & { dataset?: DOMStringMap };
  const value = dataset?.[key];
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function maybePreventContextMenu(
  event: { preventDefault: () => void },
  shouldPrevent = false,
) {
  if (shouldPrevent) {
    event.preventDefault();
  }
}
