import React from "react";

export default function DashboardChart({
  title = "Ticket Volume & Resolution Trend",
  subtitle = "Weekly SLA performance",
  bars = [
    { label: "Mon", total: 42, resolved: 35 },
    { label: "Tue", total: 58, resolved: 49 },
    { label: "Wed", total: 51, resolved: 44 },
    { label: "Thu", total: 67, resolved: 60 },
    { label: "Fri", total: 49, resolved: 45 },
  ],
  className = "",
}) {
  const maxVal = Math.max(...bars.map((b) => b.total || 1), 1);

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
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">{title}</h4>
          <p className="text-xs opacity-70">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--brand-600)" }}
            />
            Incoming
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--brand-300)" }}
            />
            Resolved
          </span>
        </div>
      </div>

      <div className="grid grid-cols-5 items-end gap-3 h-36 pt-2">
        {bars.map((item) => {
          const totalPct = Math.max(12, Math.round((item.total / maxVal) * 100));
          const resolvedPct = Math.max(8, Math.round((item.resolved / maxVal) * 100));
          return (
            <div key={item.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
              <div className="flex w-full max-w-[38px] items-end justify-center gap-1 h-24">
                <div
                  className="w-3 rounded-t-md transition-all"
                  style={{
                    height: `${totalPct}%`,
                    backgroundColor: "var(--brand-600)",
                  }}
                  title={`Total: ${item.total}`}
                />
                <div
                  className="w-3 rounded-t-md transition-all"
                  style={{
                    height: `${resolvedPct}%`,
                    backgroundColor: "var(--brand-300)",
                  }}
                  title={`Resolved: ${item.resolved}`}
                />
              </div>
              <span className="text-[11px] font-medium opacity-75">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
