/**
 * Centralized Frontend Dashboard Template Registry.
 * Developers can register new structural layout definitions via registerLayoutDefinition(),
 * while Admin manages theme tokens, layout flags, and role assignments via the CRM UI.
 */

const layoutMap = new Map([
  [
    "emerald-sidebar",
    {
      key: "emerald-sidebar",
      name: "Executive Sidebar Layout",
      badge: "Classic CRM",
      description: "Left navigation rail with featured KPI hero card and operational grid.",
    },
  ],
  [
    "agent-glass",
    {
      key: "agent-glass",
      name: "Workspace Glass Layout",
      badge: "Agent Focus",
      description: "Translucent surfaces with compact pill navigation and live queue status.",
    },
  ],
  [
    "teal-portal",
    {
      key: "teal-portal",
      name: "Customer Portal Hero Layout",
      badge: "Portal View",
      description: "Top gradient welcome banner with progress ring and streamlined ticket feed.",
    },
  ],
  [
    "compact-topbar",
    {
      key: "compact-topbar",
      name: "Compact Topbar Operations",
      badge: "High Density",
      description: "Full-width top navigation bar maximizing screen space for dense triage.",
    },
  ],
  [
    "split-analytics",
    {
      key: "split-analytics",
      name: "Split Analytics Studio",
      badge: "Analytics",
      description: "Balanced chart and metric command layout for leads and QA reviewers.",
    },
  ],
]);

export function registerLayoutDefinition(def) {
  if (!def?.key) return;
  layoutMap.set(def.key, def);
}

export function getRegisteredLayouts() {
  return Array.from(layoutMap.values());
}

export function getLayoutMeta(key) {
  return layoutMap.get(key) || layoutMap.get("emerald-sidebar");
}

export const RADIUS_TOKENS = {
  sharp: "0.375rem",
  rounded: "1rem",
  pill: "1.5rem",
};

export const SPACING_TOKENS = {
  compact: "0.75rem",
  comfortable: "1.25rem",
  spacious: "1.75rem",
};

export const SHADOW_TOKENS = {
  flat: "none",
  soft: "0 4px 18px rgba(15, 23, 42, 0.06)",
  elevated: "0 14px 32px rgba(15, 23, 42, 0.12)",
};

export const SIDEBAR_WIDTH_CLASSES = {
  narrow: "w-56",
  default: "w-64",
  wide: "w-72",
};

export const CONTENT_WIDTH_CLASSES = {
  standard: "max-w-[1440px] mx-auto",
  wide: "max-w-[1640px] mx-auto",
  full: "w-full",
};

export const GRID_COL_CLASSES = {
  "2-col": "grid-cols-1 md:grid-cols-2",
  "3-col": "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
  "4-col": "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
};

export const FALLBACK_DESIGN_TEMPLATE = {
  templateId: "crm-teal-portal",
  name: "Teal Customer Portal",
  layoutType: "teal-portal",
  version: 1,
  themeConfiguration: {
    mode: "light",
    supportsDarkMode: true,
    colors: {
      primary: "#009688",
      secondary: "#00695C",
      accent: "#4DB6AC",
      background: "#F4FAFA",
      sidebar: "#FFFFFF",
      header: "#FFFFFF",
      surface: "#FFFFFF",
      cardBackground: "#FFFFFF",
      text: "#113834",
      buttonText: "#FFFFFF",
      border: "#DCEFEF",
    },
    darkColors: {
      primary: "#26A69A",
      secondary: "#004D40",
      accent: "#00897B",
      background: "#0A1716",
      sidebar: "#102120",
      header: "#102120",
      surface: "#122624",
      cardBackground: "#122624",
      text: "#E0F2F1",
      buttonText: "#FFFFFF",
      border: "#1F3F3B",
    },
    typography: { fontFamily: "Inter, Arial, sans-serif" },
    shape: { borderRadius: "rounded", spacing: "comfortable", shadowStyle: "soft" },
  },
  layoutConfiguration: {
    sidebarPosition: "left",
    sidebarWidth: "default",
    collapsibleSidebar: true,
    headerPosition: "sticky",
    contentWidth: "wide",
    gridLayout: "4-col",
    cardArrangement: "featured-first",
    navigationStyle: "pills",
    responsiveLayout: "adaptive",
  },
  componentConfiguration: {
    showStatCards: true,
    showCharts: true,
    showTables: true,
    showRecentActivity: true,
    showProfileCard: true,
    showNotifications: true,
    navAppearance: "icons-and-labels",
  },
};
