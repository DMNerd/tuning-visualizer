import { useEffect, useRef, useState } from "react";

import type {
  UrlShareInstrumentDomain,
  UrlShareTheoryDomain,
} from "@features/share/hooks/useUrlShareHydration";
import {
  followLink,
  isSameInstrument,
  isSameSong,
  OPENER_READY,
  readOpenerLink,
} from "@features/share/model/openerLink";
import {
  applyShareTheory,
  parseShareTheoryParams,
  resolveShareTheory,
} from "@features/share/model/shareTheoryParams";
import { useTheoryStore } from "@features/theory/store/useTheoryStore";

export interface UseOpenerLinkArgs {
  theoryDomain: UrlShareTheoryDomain;
  instrumentDomain: UrlShareInstrumentDomain;
  /** The link in the address has been applied. */
  isSettled: boolean;
}

/**
 * Follows the page that opened the app, such as a song whose capo is moved.
 * That page can only do what a link can (docs/link-parameters.md).
 */
export function useOpenerLink({
  theoryDomain,
  instrumentDomain,
  isSettled,
}: UseOpenerLinkArgs): void {
  // Read before the hydration clears the address
  const [opened] = useState(() => new URLSearchParams(window.location.search));
  const lastRef = useRef(opened);

  useEffect(() => {
    if (!isSettled) return;
    const onMessage = (event: MessageEvent<unknown>) => {
      if (!window.opener || event.source !== window.opener) return;
      const query = readOpenerLink(event.data);
      if (!query) return;
      const last = lastRef.current;
      if (!isSameInstrument(query, last)) {
        // Opened like a link, which sets up the whole instrument
        window.location.replace(`${window.location.pathname}?${query}`);
        return;
      }
      // An answer with nothing new must not undo what was changed here
      if (!query.has("ch") && isSameSong(query, last)) return;
      lastRef.current = query;

      const { system, scale, chord } = theoryDomain;
      const context = {
        divisions: system.system.divisions,
        scales: scale.scaleOptions,
        frets: instrumentDomain.instrumentDerived.drawFrets,
        nameForPc: system.nameForPc,
      };
      const theory = useTheoryStore.getState();
      const values = followLink(
        resolveShareTheory(parseShareTheoryParams(query) ?? {}, context),
        theory,
        context,
      );
      applyShareTheory(values, {
        ...chord,
        // A chord that is only moved along stays hidden if it was
        setShowChord: (show) =>
          chord.setShowChord(query.has("ch") ? show : theory.showChord),
        setRoot: system.setRoot,
        setScale: scale.setScale,
        setCapoFret: instrumentDomain.capo.setCapoFret,
      });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isSettled, theoryDomain, instrumentDomain]);

  // Also when the app is looked at again: the other page may have been
  // reloaded, or a phone may have dropped its messages.
  useEffect(() => {
    if (!isSettled) return;
    const announce = () => {
      if (document.visibilityState !== "visible") return;
      const opener = window.opener as Window | null;
      opener?.postMessage({ type: OPENER_READY }, "*");
    };
    announce();
    document.addEventListener("visibilitychange", announce);
    return () => document.removeEventListener("visibilitychange", announce);
  }, [isSettled]);
}
