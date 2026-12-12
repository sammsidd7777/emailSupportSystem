import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUpRight,
  GitCommitHorizontal,
  Inbox,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import {
  useGetAgentTicketBucketsQuery,
  useGetTicketEscalationHistoryQuery,
} from "../../services/RTK/ticketTransferApi";
import EscalationTimeline from "./EscalationTimeline";

const BUCKET_TABS = [
  { key: "assigned", label: "My Assigned Tickets", icon: Inbox },
  { key: "receivedFromAgents", label: "Received from Agents", icon: ArrowRightLeft },
  { key: "transferredByMe", label: "Transferred by Me", icon: Send },
  { key: "escalatedByMe", label: "Escalated by Me", icon: AlertTriangle },
  { key: "returnedToMe", label: "Returned to Me", icon: RotateCcw },
];

export default function AgentTransferBucketsSection() {
  const [activeBucket, setActiveBucket] = useState("receivedFromAgents");
  const [chainTicketId, setChainTicketId] = useState(null);
  const navigate = useNavigate();

  const { data, isLoading } = useGetAgentTicketBucketsQuery();
  const { data: chainData, isFetching: loadingChain } =
    useGetTicketEscalationHistoryQuery(chainTicketId, { skip: !chainTicketId });

  const buckets = data?.buckets || {
    assigned: [],
    receivedFromAgents: [],
    transferredByMe: [],
    escalatedByMe: [],
    returnedToMe: [],
  };

  const rows = buckets[activeBucket] || [];

  return (
    <section
      className="crm-card rounded-[28px] border border-white/80 bg-white/75 p-4 sm:p-6 space-y-4"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-brand-700" />
            Transfer & Escalation Tracking
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Track tickets received, transferred, escalated to Admin, and returned with full ownership history.
          </p>
        </div>
      </div>

      {/* Bucket Tabs */}
      <div className="flex flex-wrap gap-2">
        {BUCKET_TABS.map(({ key, label, icon: Icon }) => {
          const count = (buckets[key] || []).length;
          const active = activeBucket === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveBucket(key)}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-brand-900 text-white shadow-sm"
                  : "border border-line bg-surface hover:bg-surface-muted"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-surface-muted text-neutral-700"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tickets List */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-neutral-100" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-xs text-neutral-500 border border-dashed border-line rounded-2xl">
          No tickets in this tracking bucket yet.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((t) => {
            const currentOwner =
              t.EscalationStatus === "ESCALATED_TO_ADMIN"
                ? "Admin Queue"
                : t.AssignedTo?.Name || t.AssignedTo?.Email || "Unassigned";
            const originalOwner =
              t.OriginalAssignedTo?.Name || t.OriginalAssignedTo?.Email || currentOwner;

            return (
              <div
                key={t._id}
                className="rounded-2xl border p-4 space-y-3 flex flex-col justify-between"
                style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)" }}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-brand-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {t.TicketNumber || String(t._id).slice(-6)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                        {String(t.Status || "open").replace(/_/g, " ")}
                      </span>
                      {t.EscalationStatus && t.EscalationStatus !== "NONE" && (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                          {t.EscalationStatus.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm font-bold line-clamp-1">
                    {t.Subject || "Untitled ticket"}
                  </p>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-muted p-2.5 text-[11px]">
                    <div>
                      <span className="opacity-65 block">Current Owner</span>
                      <span className="font-semibold truncate block">{currentOwner}</span>
                    </div>
                    <div>
                      <span className="opacity-65 block">Original Owner</span>
                      <span className="font-semibold truncate block">{originalOwner}</span>
                    </div>
                  </div>

                  {t.latestEvent?.reason && (
                    <p className="text-[11px] text-neutral-600 line-clamp-2">
                      <strong>Latest ({t.latestEvent.actionType.replace(/_/g, " ")}):</strong>{" "}
                      {t.latestEvent.reason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs">
                  <button
                    type="button"
                    onClick={() => setChainTicketId(t._id)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium hover:bg-surface-muted"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <GitCommitHorizontal className="h-3.5 w-3.5" />
                    Activity Timeline ({t.historyCount || 1})
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/agent/tickets/${t._id}`)}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-900 px-3 py-1.5 font-semibold text-white hover:opacity-95"
                  >
                    Open Ticket <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Timeline Preview Modal */}
      {chainTicketId &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div
              className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl"
              style={{ backgroundColor: "#ffffff", color: "#0f172a", borderColor: "#e2e8f0" }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">
                    Ownership & Escalation Chain {chainData?.ticket?.TicketNumber || ""}
                  </h3>
                  <p className="text-xs text-slate-500">{chainData?.ticket?.Subject || ""}</p>
                </div>
                <button
                  type="button"
                  aria-label="Close timeline modal"
                  onClick={() => setChainTicketId(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <EscalationTimeline
                timeline={chainData?.timeline || []}
                isLoading={loadingChain}
              />
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
