import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { useLatest } from "@shared/hooks/stateHooks";

export type KeyMatcher = string | boolean | ((event: KeyboardEvent) => boolean);

type KeyEventName = "keydown" | "keyup";

function matchesKey(key: KeyMatcher, event: KeyboardEvent) {
  if (typeof key === "function") return key(event);
  if (typeof key === "string") return event.key === key;
  return Boolean(key);
}

// Window key listener. key: event.key string, predicate, or true for any key.
// Registered once; always calls the latest key/handler.
export function useKey(
  key: KeyMatcher,
  handler: (event: KeyboardEvent) => void,
  { event = "keydown" }: { event?: KeyEventName } = {},
) {
  const keyRef = useLatest(key);
  const handlerRef = useLatest(handler);

  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (matchesKey(keyRef.current, e)) handlerRef.current(e);
    };
    window.addEventListener(event, listener);
    return () => window.removeEventListener(event, listener);
  }, [event, keyRef, handlerRef]);
}

type ClickAwayEventName = "mousedown" | "touchstart" | "pointerdown" | "click";

const DEFAULT_CLICK_AWAY_EVENTS: readonly ClickAwayEventName[] = [
  "mousedown",
  "touchstart",
];

export function useClickAway(
  ref: RefObject<Element | null>,
  onClickAway: (event: Event) => void,
  events: readonly ClickAwayEventName[] = DEFAULT_CLICK_AWAY_EVENTS,
) {
  const handlerRef = useLatest(onClickAway);
  const eventsKey = events.join(" ");

  useEffect(() => {
    const names = eventsKey.split(" ");
    const listener = (event: Event) => {
      const el = ref.current;
      if (el && !el.contains(event.target as Node | null))
        handlerRef.current(event);
    };
    names.forEach((name) => document.addEventListener(name, listener));
    return () =>
      names.forEach((name) => document.removeEventListener(name, listener));
  }, [eventsKey, ref, handlerRef]);
}

// Counted so stacked modals restore the original overflow only once.
let bodyLockCount = 0;
let bodyOverflowBeforeLock = "";

export function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return undefined;
    const { style } = document.body;
    if (bodyLockCount === 0) {
      bodyOverflowBeforeLock = style.overflow;
      style.overflow = "hidden";
    }
    bodyLockCount += 1;
    return () => {
      bodyLockCount -= 1;
      if (bodyLockCount === 0) style.overflow = bodyOverflowBeforeLock;
    };
  }, [locked]);
}

export function useMedia(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

export function useWindowHeight() {
  return useSyncExternalStore(
    subscribeResize,
    () => window.innerHeight,
    () => 0,
  );
}

type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type WebkitFullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

// Safari < 16.4 only has the webkit-prefixed Fullscreen API.
function getFullscreenElement() {
  const doc: WebkitDocument = document;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function exitFullscreen() {
  const doc: WebkitDocument = document;
  // oxlint-disable-next-line typescript/unbound-method -- invoked with .call(document)
  const exit = doc.exitFullscreen ?? doc.webkitExitFullscreen;
  return Promise.resolve(exit?.call(document)).catch(() => {});
}

// Puts ref.current in fullscreen while enabled; onClose fires when the user
// leaves fullscreen (Esc, browser UI) or the request fails.
export function useFullscreen(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  { onClose }: { onClose?: () => void } = {},
) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const onCloseRef = useLatest(onClose);

  useLayoutEffect(() => {
    const el: WebkitFullscreenElement | null = ref.current;
    if (!enabled || !el) return undefined;

    // oxlint-disable-next-line typescript/unbound-method -- invoked with .call(el)
    const request = el.requestFullscreen ?? el.webkitRequestFullscreen;
    if (!request) {
      onCloseRef.current?.();
      return undefined;
    }

    const onChange = () => {
      const active = getFullscreenElement() !== null;
      setIsFullscreen(active);
      if (!active) onCloseRef.current?.();
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);

    setIsFullscreen(true);
    Promise.resolve(request.call(el)).catch(() => {
      setIsFullscreen(false);
      onCloseRef.current?.();
    });

    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      setIsFullscreen(false);
      if (getFullscreenElement()) void exitFullscreen();
    };
  }, [enabled, ref, onCloseRef]);

  return isFullscreen;
}
