import React from "react";
import { Bell } from "lucide-react";

export default function DashboardNotifications({
  items = [
    { id: "1", title: "Ticket #2041 assigned", time: "2m ago" },
    { id: "2", title: "SLA target on track (96%)", time: "14m ago" },
  ],
  className = "",
}) {
  return (
    <div
      className={`border p-4 ${className}`}
      style={{
        backgroundColor: "var(--crm-card-bg, var(--surface))",
        borderColor: "var(--line)",
        color: "var(--text)",
        borderRadius: "var(--crm-radius, 1rem)",
        boxShadow: "var(--crm-shadow, 0 4px 18px rgba(15, 23, 42, 0.06))",
      }}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4" style={{ color: "var(--brand-600)" }} />
          <h4 className="text-sm font-semibold">Recent Activity & Alerts</h4>
        </div>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
          style={{ backgroundColor: "var(--brand-100)", color: "var(--brand-800)" }}
        >
          {items.length}
        </span>
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs"
            style={{ backgroundColor: "var(--surface-muted)" }}
          >
            <span className="truncate font-medium">{item.title}</span>
            <span className="shrink-0 text-[11px] opacity-65">{item.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
