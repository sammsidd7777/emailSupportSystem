import { useCallback, useEffect, useState } from "react";

/**
 * UI-only preference: is the desktop sidebar collapsed into the floating dock?
 *
 * - Stored in this browser's localStorage under a per-layout key, so it never
 *   touches Redux, the API, or any shared/account-level setting and never
 *   affects other users.
 * - Falls back gracefully when storage is unavailable (private mode, etc.).
 */
const PREFIX = "bitmax:sidebar-collapsed:";

const read = (key) => {
  try {
    return window.localStorage.getItem(PREFIX + key) === "1";
  } catch {
    return false;
  }
};

const useSidebarCollapse = (key) => {
  const [collapsed, setCollapsed] = useState(() => read(key));

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFIX + key, collapsed ? "1" : "0");
    } catch {
      /* ignore - preference just won't persist */
    }
  }, [key, collapsed]);

  const collapse = useCallback(() => setCollapsed(true), []);
  const expand = useCallback(() => setCollapsed(false), []);
  const toggle = useCallback(() => setCollapsed((v) => !v), []);

  return { collapsed, collapse, expand, toggle };
};

export default useSidebarCollapse;
