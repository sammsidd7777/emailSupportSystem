import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
  Ticket,
  UserCheck,
  UserPlus,
} from "lucide-react";

const ACTION_META = {
  TICKET_CREATED: {
    label: "Ticket Created",
    icon: Ticket,
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
  },
  ADMIN_ASSIGNED: {
    label: "Admin Assigned",
    icon: UserPlus,
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
  },
  AGENT_CLAIMED: {
    label: "Agent Claimed",
    icon: UserCheck,
    badge: "bg-brand-50 text-brand-700 border-brand-200",
    dot: "bg-brand-600",
  },
  AGENT_TRANSFERRED: {
    label: "Agent Transferred",
    icon: ArrowRightLeft,
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-600",
  },
  ESCALATED_TO_ADMIN: {
    label: "Escalated to Admin",
    icon: AlertTriangle,
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-600",
  },
  ADMIN_REASSIGNED: {
    label: "Admin Reassigned",
    icon: ShieldCheck,
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  RETURNED_TO_AGENT: {
    label: "Returned to Agent",
    icon: RotateCcw,
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    dot: "bg-purple-600",
  },
  STATUS_UPDATED: {
    label: "Status Updated",
    icon: Clock,
    badge: "bg-neutral-100 text-neutral-700 border-neutral-200",
    dot: "bg-neutral-500",
  },
  TICKET_RESOLVED: {
    label: "Ticket Resolved",
    icon: CheckCircle2,
    badge: "bg-emerald-100 text-emerald-800 border-emerald-300",
    dot: "bg-emerald-600",
  },
  TICKET_CLOSED: {
    label: "Ticket Closed",
    icon: CheckCircle2,
    badge: "bg-neutral-200 text-neutral-800 border-neutral-300",
    dot: "bg-neutral-700",
  },
};

function formatOwner(userObj, roleHint) {
  if (userObj && typeof userObj === "object") {
    return userObj.Name || userObj.Email || roleHint || "System";
  }
  if (roleHint === "admin") return "Admin Queue";
  if (roleHint === "customer") return "Customer";
  if (roleHint === "system") return "Unassigned Queue";
  return roleHint || "—";
}

export default function EscalationTimeline({ timeline = [], isLoading = false, emptyText = "No transfer or escalation activity recorded yet." }) {
  if (isLoading) {
    return (
      <div className="space-y-3 py-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-neutral-100" />
        ))}
      </div>
    );
  }

  if (!timeline.length) {
    return (
      <p className="py-6 text-center text-xs opacity-65">{emptyText}</p>
    );
  }

  return (
    <div className="relative pl-6 space-y-5 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-line">
      {timeline.map((ev, index) => {
        const meta = ACTION_META[ev.actionType] || ACTION_META.STATUS_UPDATED;
        const Icon = meta.icon;
        const fromName = formatOwner(ev.fromAgentId, ev.fromRole);
        const toName = formatOwner(ev.toAgentId, ev.toRole);
        const actorName = formatOwner(ev.performedBy, ev.fromRole);

        return (
          <div key={ev._id || index} className="relative">
            <span
              className={`absolute -left-6 top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-white ring-4 ring-surface ${meta.dot}`}
            >
              <Icon className="h-3 w-3" />
            </span>

            <div
              className="rounded-2xl border p-3.5 text-xs space-y-2"
              style={{
                borderColor: "var(--line)",
                backgroundColor: "var(--surface-muted)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                    {meta.label}
                  </span>
                  {ev.priorityLevel && (
                    <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase border border-line">
                      Priority: {ev.priorityLevel}
                    </span>
                  )}
                  {(ev.previousStatus || ev.newStatus) && (
                    <span className="text-[11px] opacity-75">
                      Status: <strong>{ev.previousStatus || "—"}</strong>{" "}
                      <ArrowRight className="inline h-3 w-3 mx-0.5" />{" "}
                      <strong>{ev.newStatus || "—"}</strong>
                    </span>
                  )}
                </div>

                <span className="text-[11px] opacity-65 whitespace-nowrap">
                  {ev.timestamp
                    ? new Date(ev.timestamp).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                <span className="opacity-70">Previous:</span>
                <span className="font-semibold">{fromName}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                <span className="opacity-70">New Owner:</span>
                <span className="font-semibold text-brand-700">{toName}</span>
                <span className="ml-auto text-[11px] opacity-65">By: {actorName}</span>
              </div>

              {ev.reason && (
                <p className="text-xs leading-relaxed">
                  <strong className="opacity-75">Reason:</strong> {ev.reason}
                </p>
              )}

              {ev.description && (
                <p className="text-xs leading-relaxed opacity-85">
                  <strong className="opacity-75">Issue Description:</strong> {ev.description}
                </p>
              )}

              {ev.internalNote && (
                <div
                  className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900"
                >
                  <strong>Internal Note:</strong> {ev.internalNote}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
