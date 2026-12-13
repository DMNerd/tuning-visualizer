import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  type DependencyList,
  type EffectCallback,
  type RefObject,
} from "react";

// Ref that always holds the latest render's value, for stable callbacks.
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  // oxlint-disable-next-line react/refs -- the point of the hook: updated during render
  ref.current = value;
  return ref;
}

export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T | undefined>(undefined);
  useEffect(() => {
    ref.current = value;
  });
  // oxlint-disable-next-line react/refs -- the last render's value, read during render
  return ref.current;
}

export function useMountedState() {
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  return useCallback(() => mountedRef.current, []);
}

// useEffect that skips the mount run. The flag resets on unmount so
// StrictMode's simulated remount also counts as a mount.
export function useUpdateEffect(effect: EffectCallback, deps?: DependencyList) {
  const isMountRef = useRef(true);

  useEffect(() => {
    if (isMountRef.current) {
      isMountRef.current = false;
      return undefined;
    }
    return effect();
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- caller owns deps
  }, deps);

  useEffect(
    () => () => {
      isMountRef.current = true;
    },
    [],
  );
}

function toggleReducer(state: boolean, next?: unknown): boolean {
  return typeof next === "boolean" ? next : !state;
}

// toggle() flips; toggle(true/false) sets. Non-boolean args (events) flip.
export function useToggle(initialValue: boolean) {
  return useReducer(toggleReducer, initialValue);
}

// Runs fn once deps have been stable for ms.
export function useDebounce(fn: () => void, ms: number, deps: DependencyList) {
  const fnRef = useLatest(fn);

  useEffect(() => {
    const id = setTimeout(() => fnRef.current(), ms);
    return () => clearTimeout(id);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- caller owns deps
  }, [...deps, ms]);
}
