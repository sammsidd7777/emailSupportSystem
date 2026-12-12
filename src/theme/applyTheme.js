import {
  DEFAULT_THEME,
  MODES,
  ROLES,
  toThemeRole,
} from "./themeDefaults";
import { paletteToCssVars } from "./colorUtils";
import {
  FALLBACK_DESIGN_TEMPLATE,
  RADIUS_TOKENS,
  SHADOW_TOKENS,
  SPACING_TOKENS,
} from "../design/templateRegistry";

const STYLE_ID = "bitmax-theme-vars";
const CACHE_KEY = "bitmax:theme-cache";
const DESIGN_CACHE_KEY = "bitmax:design-cache";
const USER_KEY = "user";
const TRANSITION_CLASS = "theme-transition";
const TRANSITION_MS = 320;

/* ----------------------------- sanitizing ----------------------------- */

const isPalette = (p) =>
  p && typeof p === "object" &&
  ["primary", "secondary", "accent", "background", "surface", "text", "border"]
    .every((k) => typeof p[k] === "string");

/**
 * Returns a complete, safe theme object. Any missing or malformed piece falls
 * back to the default, so a partial or bad response can never blank the UI.
 */
export const sanitizeTheme = (input) => {
  const mode = MODES.includes(input?.mode) ? input.mode : DEFAULT_THEME.mode;
  const roles = {};

  ROLES.forEach((role) => {
    roles[role] = {};
    MODES.forEach((m) => {
      const candidate = input?.roles?.[role]?.[m];
      roles[role][m] = isPalette(candidate)
        ? candidate
        : DEFAULT_THEME.roles[role][m];
    });
  });

  return { ...DEFAULT_THEME, ...input, mode, roles };
};

export const normalizeDesignTemplate = (tpl) => {
  if (!tpl || !tpl.themeConfiguration?.colors) {
    return FALLBACK_DESIGN_TEMPLATE;
  }
  return {
    ...FALLBACK_DESIGN_TEMPLATE,
    ...tpl,
    themeConfiguration: {
      ...FALLBACK_DESIGN_TEMPLATE.themeConfiguration,
      ...tpl.themeConfiguration,
      colors: {
        ...FALLBACK_DESIGN_TEMPLATE.themeConfiguration.colors,
        ...(tpl.themeConfiguration.colors || {}),
      },
      darkColors: {
        ...FALLBACK_DESIGN_TEMPLATE.themeConfiguration.darkColors,
        ...(tpl.themeConfiguration.darkColors || tpl.themeConfiguration.colors || {}),
      },
      typography: {
        ...FALLBACK_DESIGN_TEMPLATE.themeConfiguration.typography,
        ...(tpl.themeConfiguration.typography || {}),
      },
      shape: {
        ...FALLBACK_DESIGN_TEMPLATE.themeConfiguration.shape,
        ...(tpl.themeConfiguration.shape || {}),
      },
    },
    layoutConfiguration: {
      ...FALLBACK_DESIGN_TEMPLATE.layoutConfiguration,
      ...(tpl.layoutConfiguration || {}),
    },
    componentConfiguration: {
      ...FALLBACK_DESIGN_TEMPLATE.componentConfiguration,
      ...(tpl.componentConfiguration || {}),
    },
  };
};

/* ------------------------------ DOM apply ----------------------------- */

/** CSS text: one rule per role, using the palette for the active mode. */
export const buildThemeCss = (config) =>
  ROLES.map((role) => {
    const palette = config.roles[role][config.mode];
    const decls = Object.entries(paletteToCssVars(palette))
      .map(([name, value]) => `${name}:${value};`)
      .join("");
    return `:root[data-role="${role}"]{${decls}}`;
  }).join("\n");

export const buildTemplateVars = (rawTemplate, modeOverride = null) => {
  const tpl = normalizeDesignTemplate(rawTemplate);
  const tc = tpl.themeConfiguration;
  const requestedMode = modeOverride || tc.mode || "light";
  const activeMode =
    requestedMode === "dark" && tc.supportsDarkMode !== false ? "dark" : "light";
  const palette = activeMode === "dark" ? tc.darkColors : tc.colors;

  const vars = {
    ...paletteToCssVars(palette),
    "--crm-sidebar-bg": palette.sidebar || palette.surface,
    "--crm-header-bg": palette.header || palette.surface,
    "--crm-card-bg": palette.cardBackground || palette.surface,
    "--crm-btn-text": palette.buttonText || "#ffffff",
    "--crm-font-family": tc.typography?.fontFamily || "Inter, Arial, sans-serif",
    "--crm-radius": RADIUS_TOKENS[tc.shape?.borderRadius] || "1rem",
    "--crm-spacing": SPACING_TOKENS[tc.shape?.spacing] || "1.25rem",
    "--crm-shadow": SHADOW_TOKENS[tc.shape?.shadowStyle] || SHADOW_TOKENS.soft,
  };

  return { tpl, activeMode, vars };
};

const ensureStyleEl = () => {
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement("style");
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  return el;
};

let transitionTimer = null;

/**
 * Applies a legacy theme object to the document.
 */
export const applyTheme = (rawConfig, roleKey = "customer") => {
  const config = sanitizeTheme(rawConfig);
  const root = document.documentElement;
  const modeChanged = root.dataset.mode && root.dataset.mode !== config.mode;

  ensureStyleEl().textContent = buildThemeCss(config);

  root.dataset.role = ROLES.includes(roleKey) ? roleKey : "customer";
  root.dataset.mode = config.mode;
  root.classList.toggle("dark", config.mode === "dark");
  root.style.colorScheme = config.mode;

  if (modeChanged) {
    root.classList.add(TRANSITION_CLASS);
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(
      () => root.classList.remove(TRANSITION_CLASS),
      TRANSITION_MS
    );
  }
  return config;
};

/**
 * Applies a full Dashboard Design Template to the document root.
 */
export const applyDesignTemplate = (rawTemplate, roleKey = "customer", modeOverride = null) => {
  const { tpl, activeMode, vars } = buildTemplateVars(rawTemplate, modeOverride);
  const root = document.documentElement;
  const modeChanged = root.dataset.mode && root.dataset.mode !== activeMode;

  const decls = Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join("");
  ensureStyleEl().textContent = `:root,:root[data-role]{${decls}}`;

  root.dataset.role = ROLES.includes(roleKey) ? roleKey : "customer";
  root.dataset.layout = tpl.layoutType || "emerald-sidebar";
  root.dataset.mode = activeMode;
  root.classList.toggle("dark", activeMode === "dark");
  root.style.colorScheme = activeMode;

  if (modeChanged) {
    root.classList.add(TRANSITION_CLASS);
    clearTimeout(transitionTimer);
    transitionTimer = setTimeout(
      () => root.classList.remove(TRANSITION_CLASS),
      TRANSITION_MS
    );
  }
  return tpl;
};

/* ------------------------------ cache -------------------------------- */

export const readCachedTheme = () => {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    return raw ? sanitizeTheme(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

export const writeCachedTheme = (config) => {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(config));
  } catch {
    /* storage unavailable */
  }
};

export const readCachedDesign = (roleKey = null) => {
  try {
    const raw = window.localStorage.getItem(DESIGN_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    const key = roleKey || readRawStoredRoleKey();
    return map?.[key] ? normalizeDesignTemplate(map[key]) : null;
  } catch {
    return null;
  }
};

export const writeCachedDesign = (roleKey, template) => {
  try {
    const raw = window.localStorage.getItem(DESIGN_CACHE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[roleKey || "customer"] = template;
    window.localStorage.setItem(DESIGN_CACHE_KEY, JSON.stringify(map));
  } catch {
    /* storage unavailable */
  }
};

export const readRawStoredRoleKey = () => {
  try {
    const user = JSON.parse(window.localStorage.getItem(USER_KEY) || "null");
    return user?.role || user?.Role || "customer";
  } catch {
    return "customer";
  }
};

/** Role of the signed-in user, read from the same key the auth slice uses. */
export const readStoredRoleKey = () => {
  try {
    const user = JSON.parse(window.localStorage.getItem(USER_KEY) || "null");
    return toThemeRole(user?.role || user?.Role);
  } catch {
    return "customer";
  }
};

/**
 * Runs before React renders so the first paint already uses the cached design/theme.
 */
export const bootstrapTheme = () => {
  const roleKey = readStoredRoleKey();
  const cachedDesign = readCachedDesign(readRawStoredRoleKey());
  if (cachedDesign) {
    return applyDesignTemplate(cachedDesign, roleKey);
  }
  return applyTheme(readCachedTheme() ?? DEFAULT_THEME, roleKey);
};
