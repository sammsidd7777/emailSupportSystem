import React from "react";
import { Bell, Search } from "lucide-react";

export default function DashboardHeader({
  title = "Overview",
  subtitle = "",
  sticky = true,
  userName = "CRM User",
  roleLabel = "Role",
  showNotifications = true,
  showProfile = true,
  rightActions = null,
}) {
  return (
    <header
      className={`${
        sticky ? "sticky top-0 z-20" : ""
      } border-b px-4 py-3 flex flex-wrap items-center justify-between gap-3`}
      style={{
        backgroundColor: "var(--crm-header-bg, var(--surface))",
        borderColor: "var(--line)",
        color: "var(--text)",
      }}
    >
      <div className="min-w-0">
        <h2 className="text-base font-bold truncate">{title}</h2>
        {subtitle && <p className="text-xs opacity-70 truncate">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2.5">
        <div
          className="hidden sm:flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs opacity-80"
          style={{
            borderColor: "var(--line)",
            backgroundColor: "var(--surface-muted)",
          }}
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search tickets...</span>
        </div>

        {rightActions}

        {showNotifications && (
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg border"
            style={{
              borderColor: "var(--line)",
              backgroundColor: "var(--surface-muted)",
            }}
          >
            <Bell className="h-4 w-4" style={{ color: "var(--brand-700)" }} />
          </div>
        )}

        {showProfile && (
          <div className="flex items-center gap-2 pl-1">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
              style={{
                backgroundColor: "var(--brand-700)",
                color: "var(--crm-btn-text, #ffffff)",
              }}
            >
              {(userName || "U").charAt(0).toUpperCase()}
            </div>
            <div className="hidden md:block leading-tight">
              <p className="text-xs font-semibold">{userName}</p>
              <p className="text-[10px] opacity-65">{roleLabel}</p>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
