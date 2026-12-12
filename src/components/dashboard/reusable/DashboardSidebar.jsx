import React from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import DashboardNavigation from "./DashboardNavigation";
import { SIDEBAR_WIDTH_CLASSES } from "../../../design/templateRegistry";

export default function DashboardSidebar({
  brandName = "Bitmax CRM",
  brandTag = "Workspace",
  items = [],
  activeKey,
  onSelect,
  sidebarPosition = "left",
  sidebarWidth = "default",
  collapsibleSidebar = true,
  navigationStyle = "sidebar-list",
  navAppearance = "icons-and-labels",
  collapsed = false,
  onToggleCollapse,
  footer = null,
}) {
  if (sidebarPosition === "top") {
    return (
      <div
        className="w-full border-b px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: "var(--crm-sidebar-bg, var(--surface))",
          borderColor: "var(--line)",
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold"
            style={{
              backgroundColor: "var(--brand-700)",
              color: "var(--crm-btn-text, #ffffff)",
            }}
          >
            {brandName.slice(0, 2).toUpperCase()}
          </div>
          <span className="text-sm font-bold">{brandName}</span>
        </div>

        <DashboardNavigation
          items={items}
          activeKey={activeKey}
          onSelect={onSelect}
          navigationStyle={navigationStyle}
          navAppearance={navAppearance}
          horizontal
        />
      </div>
    );
  }

  const widthClass = collapsed
    ? "w-16"
    : SIDEBAR_WIDTH_CLASSES[sidebarWidth] || SIDEBAR_WIDTH_CLASSES.default;

  return (
    <aside
      className={`${widthClass} shrink-0 border-${
        sidebarPosition === "right" ? "l" : "r"
      } flex flex-col justify-between p-3 transition-all`}
      style={{
        backgroundColor: "var(--crm-sidebar-bg, var(--surface))",
        borderColor: "var(--line)",
      }}
    >
      <div>
        <div className="mb-4 flex items-center justify-between gap-2 px-1">
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                style={{
                  backgroundColor: "var(--brand-700)",
                  color: "var(--crm-btn-text, #ffffff)",
                }}
              >
                {brandName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight">{brandName}</p>
                <p className="truncate text-[10px] opacity-65">{brandTag}</p>
              </div>
            </div>
          )}
          {collapsibleSidebar && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 hover:opacity-80"
              style={{ color: "var(--text)" }}
              aria-label="Toggle sidebar"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <DashboardNavigation
          items={items}
          activeKey={activeKey}
          onSelect={onSelect}
          navigationStyle={navigationStyle}
          navAppearance={navAppearance}
          collapsed={collapsed}
        />
      </div>

      {footer && !collapsed && <div className="pt-3">{footer}</div>}
    </aside>
  );
}
