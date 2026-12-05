// Tiny event bridge so any control can open the search palette without importing it.
export const OPEN_SEARCH_EVENT = "nuuvixx:open-search";

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}
