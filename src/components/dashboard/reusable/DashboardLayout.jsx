import React, { useState } from "react";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";
import { CONTENT_WIDTH_CLASSES, SPACING_TOKENS } from "../../../design/templateRegistry";

export default function DashboardLayout({
  layoutConfig = {},
  themeConfig = {},
  componentConfig = {},
  brandName = "Bitmax CRM",
  brandTag = "Operations",
  navItems = [],
  activeNavKey,
  onSelectNav,
  headerTitle = "Dashboard",
  headerSubtitle = "",
  userName = "CRM User",
  roleLabel = "Member",
  showSidebar = true,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const sidebarPosition = layoutConfig.sidebarPosition || "left";
  const headerPosition = layoutConfig.headerPosition || "sticky";
  const contentWidthClass =
    CONTENT_WIDTH_CLASSES[layoutConfig.contentWidth] || CONTENT_WIDTH_CLASSES.wide;
  const pad = SPACING_TOKENS[themeConfig?.shape?.spacing] || SPACING_TOKENS.comfortable;

  const isTopBar = sidebarPosition === "top";
  const isRightSidebar = sidebarPosition === "right";

  return (
    <div
      className={`min-h-full w-full flex ${isTopBar ? "flex-col" : "flex-row"}`}
      style={{
        backgroundColor: "var(--app-bg)",
        color: "var(--text)",
        fontFamily: "var(--crm-font-family, Inter, Arial, sans-serif)",
      }}
    >
      {showSidebar && !isRightSidebar && (
        <DashboardSidebar
          brandName={brandName}
          brandTag={brandTag}
          items={navItems}
          activeKey={activeNavKey}
          onSelect={onSelectNav}
          sidebarPosition={sidebarPosition}
          sidebarWidth={layoutConfig.sidebarWidth || "default"}
          collapsibleSidebar={layoutConfig.collapsibleSidebar !== false}
          navigationStyle={layoutConfig.navigationStyle || "sidebar-list"}
          navAppearance={componentConfig.navAppearance || "icons-and-labels"}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((p) => !p)}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          sticky={headerPosition === "sticky"}
          userName={userName}
          roleLabel={roleLabel}
          showNotifications={componentConfig.showNotifications !== false}
          showProfile={componentConfig.showProfileCard !== false}
        />

        <main className="flex-1 min-w-0" style={{ padding: pad }}>
          <div className={contentWidthClass}>{children}</div>
        </main>
      </div>

      {showSidebar && isRightSidebar && (
        <DashboardSidebar
          brandName={brandName}
          brandTag={brandTag}
          items={navItems}
          activeKey={activeNavKey}
          onSelect={onSelectNav}
          sidebarPosition="right"
          sidebarWidth={layoutConfig.sidebarWidth || "default"}
          collapsibleSidebar={layoutConfig.collapsibleSidebar !== false}
          navigationStyle={layoutConfig.navigationStyle || "sidebar-list"}
          navAppearance={componentConfig.navAppearance || "icons-and-labels"}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((p) => !p)}
        />
      )}
    </div>
  );
}
