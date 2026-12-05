"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowRight, MagnifyingGlass } from "@phosphor-icons/react";
import { SEARCH_DESTINATIONS } from "@/data/navigation";
import styles from "./command-palette.module.css";

/**
 * Site search: a modal <dialog> (native focus containment and Escape) with the ARIA combobox +
 * listbox pattern. It searches page titles and descriptions; it does not generate answers.
 */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return SEARCH_DESTINATIONS;
    return SEARCH_DESTINATIONS.filter(item => {
      const text = `${item.label} ${item.note ?? ""} ${item.group}`.toLowerCase();
      return terms.every(term => text.includes(term));
    });
  }, [query]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const returnFocus = document.activeElement as HTMLElement | null;
    element.showModal();
    input.current?.focus();
    return () => { if (element.open) element.close(); returnFocus?.focus?.(); };
  }, []);

  function go(index: number) {
    const target = results[index];
    if (!target) return;
    onClose();
    router.push(target.href);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (active + step + results.length) % results.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(active);
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label="Search the site"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.panel}>
        <div className={styles.inputRow}>
          <MagnifyingGlass size={19} aria-hidden className={styles.inputIcon} />
          <input
            ref={input}
            className={styles.input}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
            aria-label="Search pages"
            placeholder="Search services, Labs and company pages"
            value={query}
            onChange={event => { setQuery(event.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
          />
          <button type="button" className={styles.close} onClick={onClose}>Esc</button>
        </div>

        <ul id={listId} role="listbox" aria-label="Pages" className={styles.results}>
          {results.map((item, index) => (
            <li
              key={item.href}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={styles.result}
              onPointerMove={() => setActive(index)}
              onClick={() => go(index)}
            >
              <span className={styles.resultText}>
                <strong>{item.label}</strong>
                {item.note && <span>{item.note}</span>}
              </span>
              <span className={styles.group}>{item.group}</span>
              <ArrowRight size={15} aria-hidden className={styles.resultArrow} />
            </li>
          ))}
        </ul>
        {!results.length && (
          <p className={styles.empty} role="status">No pages match “{query}”. Try a service name such as “feed” or “security”.</p>
        )}

        <p className={styles.footer}>
          <span><kbd>↑</kbd> <kbd>↓</kbd> to choose</span>
          <span><kbd>Enter</kbd> to open</span>
          <span><kbd>Esc</kbd> to close</span>
        </p>
      </div>
    </dialog>
  );
}
