import {
  DEFAULT_THEME,
  MODES,
  ROLES,
  toThemeRole,
} from "./themeDefaults";
import { paletteToCssVars } from "./colorUtils";

const STYLE_ID = "bitmax-theme-vars";
const CACHE_KEY = "bitmax:theme-cache";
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
 * Applies a theme to the document.
 * @param {object} rawConfig  theme object (sanitized here)
 * @param {string} roleKey    "admin" | "agent" | "customer"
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

  // Smooth, short transition only when the mode itself changes.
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
    /* storage unavailable: theme still applies for this session */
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
 * Runs before React renders so the first paint already uses the cached theme.
 * Prevents a flash of the default palette on refresh.
 */
export const bootstrapTheme = () =>
  applyTheme(readCachedTheme() ?? DEFAULT_THEME, readStoredRoleKey());
