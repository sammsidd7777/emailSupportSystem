import React from "react";

export default function DashboardTable({
  title = "Active Queue Snapshot",
  columns = [],
  rows = [],
  className = "",
}) {
  return (
    <div
      className={`border overflow-hidden ${className}`}
      style={{
        backgroundColor: "var(--crm-card-bg, var(--surface))",
        borderColor: "var(--line)",
        color: "var(--text)",
        borderRadius: "var(--crm-radius, 1rem)",
        boxShadow: "var(--crm-shadow, 0 4px 18px rgba(15, 23, 42, 0.06))",
      }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: "var(--line)" }}
      >
        <h4 className="text-sm font-semibold">{title}</h4>
        <span
          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
          style={{
            backgroundColor: "var(--brand-50)",
            color: "var(--brand-700)",
          }}
        >
          {rows.length} items
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr
              className="border-b"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--surface-muted)",
              }}
            >
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-2.5 font-semibold opacity-80 whitespace-nowrap">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={row.id || idx}
                className="border-b last:border-b-0"
                style={{ borderColor: "var(--line)" }}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-2.5 whitespace-nowrap">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
