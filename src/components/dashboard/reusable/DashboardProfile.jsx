import React from "react";
import { UserCheck } from "lucide-react";

export default function DashboardProfile({
  name = "Siddharth Kumar",
  roleLabel = "CRM Operator",
  statusText = "Available",
  className = "",
}) {
  const initial = (name || "U").charAt(0).toUpperCase();

  return (
    <div
      className={`border p-3.5 flex items-center gap-3 ${className}`}
      style={{
        backgroundColor: "var(--crm-card-bg, var(--surface))",
        borderColor: "var(--line)",
        color: "var(--text)",
        borderRadius: "var(--crm-radius, 1rem)",
      }}
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
        style={{
          backgroundColor: "var(--brand-700)",
          color: "var(--crm-btn-text, #ffffff)",
        }}
      >
        {initial}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs opacity-70">{roleLabel}</p>
      </div>
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
        style={{
          backgroundColor: "var(--brand-50)",
          color: "var(--brand-700)",
        }}
      >
        <UserCheck className="h-3 w-3" />
        {statusText}
      </span>
    </div>
  );
}
