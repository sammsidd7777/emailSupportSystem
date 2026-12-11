import { createContext, useContext, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";

import { useGetThemeQuery } from "../services/RTK/themeApi";
import { selectUserRole } from "../services/authSlice";
import { DEFAULT_THEME, toThemeRole } from "./themeDefaults";
import {
  applyTheme,
  readCachedTheme,
  writeCachedTheme,
  sanitizeTheme,
} from "./applyTheme";

const ThemeContext = createContext({
  config: DEFAULT_THEME,
  isLoading: false,
});

/**
 * Loads the backend theme and applies it for the signed-in role.
 * Renders children immediately, using the cached or default theme, so a slow
 * or failed request never blocks the app.
 */
export default function ThemeProvider({ children }) {
  const rawRole = useSelector(selectUserRole);
  const roleKey = toThemeRole(rawRole);

  const { data, isLoading } = useGetThemeQuery();

  const config = useMemo(
    () => sanitizeTheme(data ?? readCachedTheme() ?? DEFAULT_THEME),
    [data]
  );

  useEffect(() => {
    applyTheme(config, roleKey);
  }, [config, roleKey]);

  useEffect(() => {
    if (data) writeCachedTheme(sanitizeTheme(data));
  }, [data]);

  const value = useMemo(
    () => ({ config, isLoading, roleKey }),
    [config, isLoading, roleKey]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
