/**
 * Central theme configuration.
 *
 * Shape persisted by the backend (single settings document):
 * {
 *   mode: "light" | "dark",               // global, Admin-controlled
 *   roles: {
 *     admin:    { light: Palette, dark: Palette },
 *     agent:    { light: Palette, dark: Palette },
 *     customer: { light: Palette, dark: Palette },
 *   },
 *   updatedAt?: string,
 *   updatedBy?: string,
 * }
 *
 * Palette = { primary, secondary, accent, background, surface, text, border }
 */

export const ROLES = ["admin", "agent", "customer"];
export const MODES = ["light", "dark"];

export const ROLE_LABELS = {
  admin: "Admin",
  agent: "Agent",
  customer: "Customer",
};

export const MODE_LABELS = {
  light: "Light",
  dark: "Dark",
};

export const COLOR_FIELDS = [
  { key: "primary", label: "Primary", hint: "Main brand color: buttons, active navigation, links." },
  { key: "secondary", label: "Secondary", hint: "Deep shade for headings, dark buttons and the profile card." },
  { key: "accent", label: "Accent", hint: "Light highlight for badges, rings and soft fills." },
  { key: "background", label: "Background", hint: "Page background behind all cards." },
  { key: "surface", label: "Surface / Card", hint: "Cards, panels, dropdowns and modals." },
  { key: "text", label: "Text", hint: "Primary body and heading text." },
  { key: "border", label: "Border", hint: "Dividers, input outlines and card borders." },
];

export const DEFAULT_THEME = {
  mode: "light",
  roles: {
    admin: {
      light: {
        primary: "#1f7a4d",
        secondary: "#0f3d28",
        accent: "#63c192",
        background: "#e9ecea",
        surface: "#ffffff",
        text: "#0f3d28",
        border: "#e4e8e5",
      },
      dark: {
        primary: "#4cc38a",
        secondary: "#0f3d28",
        accent: "#1f7a4d",
        background: "#0b1410",
        surface: "#131f19",
        text: "#e6f2ec",
        border: "#24372e",
      },
    },
    agent: {
      light: {
        primary: "#2563eb",
        secondary: "#312e81",
        accent: "#93c5fd",
        background: "#f3f5fa",
        surface: "#ffffff",
        text: "#1e1b4b",
        border: "#e1e6f0",
      },
      dark: {
        primary: "#60a5fa",
        secondary: "#3730a3",
        accent: "#1e3a8a",
        background: "#0b0f1d",
        surface: "#131a2d",
        text: "#e4e9f7",
        border: "#263150",
      },
    },
    customer: {
      light: {
        primary: "#0d9488",
        secondary: "#115e59",
        accent: "#67e8f9",
        background: "#f2f8f7",
        surface: "#ffffff",
        text: "#134e4a",
        border: "#d7e8e5",
      },
      dark: {
        primary: "#2dd4bf",
        secondary: "#115e59",
        accent: "#155e75",
        background: "#08151a",
        surface: "#0f1f25",
        text: "#e0f2f1",
        border: "#1d3a40",
      },
    },
  },
};

/** Maps the auth role string onto a theme role key. */
export const toThemeRole = (userRole) => {
  const role = String(userRole || "").toLowerCase();
  if (role === "admin") return "admin";
  if (role === "supportagent" || role === "support_agent") return "agent";
  // Customers and logged-out visitors both use the customer identity.
  return "customer";
};
