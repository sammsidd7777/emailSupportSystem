import React from "react";

export default function DashboardCard({
  title,
  value,
  subtitle,
  icon: Icon,
  featured = false,
  className = "",
  children,
  badge,
}) {
  if (children) {
    return (
      <div
        className={`border transition-all ${className}`}
        style={{
          backgroundColor: featured ? "var(--brand-700)" : "var(--crm-card-bg, var(--surface))",
          borderColor: featured ? "var(--brand-700)" : "var(--line)",
          color: featured ? "var(--crm-btn-text, #ffffff)" : "var(--text)",
          borderRadius: "var(--crm-radius, 1rem)",
          boxShadow: "var(--crm-shadow, 0 4px 18px rgba(15, 23, 42, 0.06))",
        }}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={`border p-4 transition-all ${className}`}
      style={{
        backgroundColor: featured ? "var(--brand-700)" : "var(--crm-card-bg, var(--surface))",
        borderColor: featured ? "var(--brand-700)" : "var(--line)",
        color: featured ? "var(--crm-btn-text, #ffffff)" : "var(--text)",
        borderRadius: "var(--crm-radius, 1rem)",
        boxShadow: "var(--crm-shadow, 0 4px 18px rgba(15, 23, 42, 0.06))",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className="text-xs font-medium uppercase tracking-wider truncate"
            style={{ opacity: featured ? 0.85 : 0.68 }}
          >
            {title}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight">{value}</p>
        </div>
        {Icon && (
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: featured ? "rgba(255,255,255,0.16)" : "var(--brand-50)",
              color: featured ? "#ffffff" : "var(--brand-700)",
            }}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          <span style={{ opacity: featured ? 0.85 : 0.72 }}>{subtitle}</span>
          {badge && (
            <span
              className="rounded-full px-2 py-0.5 font-medium"
              style={{
                backgroundColor: featured ? "rgba(255,255,255,0.18)" : "var(--brand-100)",
                color: featured ? "#ffffff" : "var(--brand-800)",
              }}
            >
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
