const STATUS_STYLES = {
  pending: {
    label: "Pending",
    badge: "bg-amber-50 text-amber-700 border border-amber-200",
    dot: "bg-amber-500",
  },
  approved: {
    label: "Accepted",
    badge: "bg-sky-50 text-sky-700 border border-sky-200",
    dot: "bg-sky-500",
  },
  accepted: {
    label: "Accepted",
    badge: "bg-sky-50 text-sky-700 border border-sky-200",
    dot: "bg-sky-500",
  },
  active: {
    label: "Active Session",
    badge: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    dot: "bg-emerald-500",
  },
  ended: {
    label: "Ended",
    badge: "bg-neutral-100 text-neutral-700 border border-neutral-200",
    dot: "bg-neutral-500",
  },
  rejected: {
    label: "Rejected",
    badge: "bg-rose-50 text-rose-700 border border-rose-200",
    dot: "bg-rose-500",
  },
  revoked: {
    label: "Revoked",
    badge: "bg-red-50 text-red-700 border border-red-200",
    dot: "bg-red-500",
  },
  expired: {
    label: "Expired",
    badge: "bg-neutral-100 text-neutral-600 border border-neutral-200",
    dot: "bg-neutral-400",
  },
  cancelled: {
    label: "Cancelled",
    badge: "bg-neutral-100 text-neutral-500 border border-neutral-200",
    dot: "bg-neutral-400",
  },
};

export default function ImpersonationStatusBadge({ status }) {
  const key = String(status || "pending").toLowerCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.pending;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
