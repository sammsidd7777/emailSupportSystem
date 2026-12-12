import React from "react";

export default function DashboardNavigation({
  items = [],
  activeKey,
  onSelect,
  navigationStyle = "sidebar-list",
  navAppearance = "icons-and-labels",
  horizontal = false,
  collapsed = false,
}) {
  const isPills = navigationStyle === "pills";
  const isTabs = navigationStyle === "tabs";

  return (
    <nav className={horizontal ? "flex flex-wrap items-center gap-1.5" : "space-y-1"}>
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeKey === item.key;
        const showText = navAppearance !== "minimal" && !collapsed;

        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect?.(item.key)}
            className={`flex items-center gap-2.5 text-left text-xs font-medium transition-all ${
              horizontal ? "px-3 py-1.5" : "w-full px-3 py-2"
            } ${
              isPills
                ? "rounded-full"
                : isTabs
                ? "rounded-lg border-b-2"
                : "rounded-xl"
            }`}
            style={{
              backgroundColor: active
                ? isTabs
                  ? "var(--brand-50)"
                  : "var(--brand-700)"
                : "transparent",
              color: active
                ? isTabs
                  ? "var(--brand-800)"
                  : "var(--crm-btn-text, #ffffff)"
                : "var(--text)",
              borderColor: isTabs && active ? "var(--brand-700)" : "transparent",
            }}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            {showText && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );
}
