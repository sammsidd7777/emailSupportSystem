import { createContext, useContext, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";

import { useGetThemeQuery } from "../services/RTK/themeApi";
import {
  dashboardDesignApi,
  useGetActiveDashboardDesignQuery,
} from "../services/RTK/dashboardDesignApi";
import { selectCurrentUser, selectUserRole } from "../services/authSlice";
import { DEFAULT_THEME, toThemeRole } from "./themeDefaults";
import { FALLBACK_DESIGN_TEMPLATE } from "../design/templateRegistry";
import {
  applyTheme,
  applyDesignTemplate,
  normalizeDesignTemplate,
  readCachedTheme,
  writeCachedTheme,
  readCachedDesign,
  writeCachedDesign,
  sanitizeTheme,
} from "./applyTheme";
import { connectSocket, getSocket } from "../socket/socket";

const ThemeContext = createContext({
  config: DEFAULT_THEME,
  isLoading: false,
  roleKey: "customer",
  rawRole: "customer",
  activeDesign: null,
  template: FALLBACK_DESIGN_TEMPLATE,
  themeConfig: FALLBACK_DESIGN_TEMPLATE.themeConfiguration,
  layoutConfig: FALLBACK_DESIGN_TEMPLATE.layoutConfiguration,
  componentConfig: FALLBACK_DESIGN_TEMPLATE.componentConfiguration,
});

/**
 * Loads the backend active Dashboard Design & legacy theme palette for the signed-in role.
 * Subscribes to Socket.IO dashboard:design-updated events for instant live updates.
 */
export default function ThemeProvider({ children }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const rawRole = useSelector(selectUserRole) || "customer";
  const roleKey = toThemeRole(rawRole);

  const { data: legacyThemeData, isLoading: legacyLoading } = useGetThemeQuery();
  const {
    data: activeDesignData,
    isLoading: designLoading,
    refetch: refetchActiveDesign,
  } = useGetActiveDashboardDesignQuery(rawRole);

  const config = useMemo(
    () => sanitizeTheme(legacyThemeData ?? readCachedTheme() ?? DEFAULT_THEME),
    [legacyThemeData]
  );

  const template = useMemo(() => {
    const resolved = activeDesignData?.template || readCachedDesign(rawRole);
    return normalizeDesignTemplate(resolved);
  }, [activeDesignData, rawRole]);

  useEffect(() => {
    if (activeDesignData?.template) {
      applyDesignTemplate(template, roleKey);
      writeCachedDesign(rawRole, template);
    } else {
      applyTheme(config, roleKey);
    }
  }, [activeDesignData, template, config, roleKey, rawRole]);

  useEffect(() => {
    if (legacyThemeData) writeCachedTheme(sanitizeTheme(legacyThemeData));
  }, [legacyThemeData]);

  // Ensure authenticated users of any role listen for Admin design broadcasts
  useEffect(() => {
    if (currentUser?._id) {
      connectSocket();
    }
    let cleanupFn = null;
    const bindListener = () => {
      const sock = getSocket();
      if (!sock) return false;
      const onDesignUpdated = () => {
        dispatch(
          dashboardDesignApi.util.invalidateTags([
            "ActiveDesign",
            "RoleAssignments",
            "DesignOverview",
            "DesignTemplates",
          ])
        );
        refetchActiveDesign();
      };
      sock.on("dashboard:design-updated", onDesignUpdated);
      cleanupFn = () => sock.off("dashboard:design-updated", onDesignUpdated);
      return true;
    };

    if (!bindListener()) {
      const interval = setInterval(() => {
        if (bindListener()) clearInterval(interval);
      }, 2000);
      return () => {
        clearInterval(interval);
        if (cleanupFn) cleanupFn();
      };
    }

    return () => {
      if (cleanupFn) cleanupFn();
    };
  }, [currentUser?._id, dispatch, refetchActiveDesign]);

  const value = useMemo(
    () => ({
      config,
      isLoading: legacyLoading || designLoading,
      roleKey,
      rawRole,
      activeDesign: activeDesignData || null,
      template,
      themeConfig: template.themeConfiguration,
      layoutConfig: template.layoutConfiguration,
      componentConfig: template.componentConfiguration,
    }),
    [config, legacyLoading, designLoading, roleKey, rawRole, activeDesignData, template]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
