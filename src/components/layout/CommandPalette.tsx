"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { OPEN_SEARCH_EVENT } from "./search-events";

// The dialog (and its styles) loads only the first time someone opens search.
const SearchDialog = dynamic(() => import("./SearchDialog"), { ssr: false });

/** Opens site search on Ctrl/Cmd+K or when a control dispatches the open-search event. */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen(current => !current);
      }
    }
    const onOpen = () => setOpen(true);
    document.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  return open ? <SearchDialog onClose={() => setOpen(false)} /> : null;
}
