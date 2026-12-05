"use client";

import { useEffect } from "react";

/**
 * In-page links (`href="#…"`: skip links, the System Core chapter rail, service-page section links)
 * are plain anchors so the browser handles scrolling, `:target` and the focus starting point
 * natively. The browser records each one as a history entry without router state, and the Next.js
 * App Router ignores `popstate` for such entries: after following one, Back from another page
 * changed the URL but left the old page on screen.
 *
 * This copies the router state of the page the anchor was clicked on onto the new hash entry, so
 * Back and Forward restore the right page. Native anchor behaviour is untouched.
 */
export default function HashHistory() {
  useEffect(() => {
    let routerState: unknown = window.history.state;

    // Capture phase runs before the browser follows the link and creates the new entry.
    const remember = () => {
      if (window.history.state) routerState = window.history.state;
    };
    const adopt = () => {
      if (window.history.state === null && routerState) {
        window.history.replaceState(routerState, "", window.location.href);
      }
    };

    document.addEventListener("click", remember, true);
    window.addEventListener("hashchange", adopt);
    return () => {
      document.removeEventListener("click", remember, true);
      window.removeEventListener("hashchange", adopt);
    };
  }, []);

  return null;
}
