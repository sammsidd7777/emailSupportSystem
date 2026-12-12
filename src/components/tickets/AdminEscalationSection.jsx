import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUpRight,
  CheckCircle2,
  GitCommitHorizontal,
  RotateCcw,
  ShieldAlert,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  useAdminResolveEscalationMutation,
  useGetAdminEscalationsQuery,
  useGetTicketEscalationHistoryQuery,
  useReturnTicketToAgentMutation,
} from "../../services/RTK/ticketTransferApi";
import {
  useAssignTicketMutation,
  useGetAgentListQuery,
} from "../../services/RTK/adminApi";
import EscalationTimeline from "./EscalationTimeline";

export default function AdminEscalationSection() {
  const [filter, setFilter] = useState("all");
  const [chainTicketId, setChainTicketId] = useState(null);
  const [reassignDraft, setReassignDraft] = useState({});

  const { data, isLoading } = useGetAdminEscalationsQuery();
  const { data: agentData } = useGetAgentListQuery();
  const { data: chainData, isFetching: loadingChain } =
    useGetTicketEscalationHistoryQuery(chainTicketId, { skip: !chainTicketId });

  const [assignTicket, { isLoading: assigning }] = useAssignTicketMutation();
  const [returnTicket, { isLoading: returning }] = useReturnTicketToAgentMutation();
  const [resolveEscalation, { isLoading: resolving }] = useAdminResolveEscalationMutation();

  const stats = data?.stats || {};
  const tickets = useMemo(() => data?.tickets || [], [data?.tickets]);
  const agents = useMemo(() => agentData?.agents || [], [agentData?.agents]);

  const filteredTickets = useMemo(() => {
    if (filter === "awaiting") {
      return tickets.filter(
        (t) =>
          ["ESCALATED_TO_ADMIN", "UNDER_ADMIN_REVIEW"].includes(t.EscalationStatus) &&
          !["resolved", "closed"].includes(String(t.Status || "").toLowerCase())
      );
    }
    if (filter === "pending") {
      return tickets.filter(
        (t) =>
          !["resolved", "closed"].includes(String(t.Status || "").toLowerCase()) &&
          t.EscalationStatus !== "RESOLVED"
      );
    }
    if (filter === "transfers") {
      return tickets.filter((t) => Number(t.TransferCount || 0) > 0);
    }
    if (filter === "resolved") {
      return tickets.filter(
        (t) =>
          ["resolved", "closed"].includes(String(t.Status || "").toLowerCase()) ||
          t.EscalationStatus === "RESOLVED"
      );
    }
    return tickets;
  }, [tickets, filter]);

  const handleAssign = async (ticketId) => {
    const agentId = reassignDraft[ticketId];
    if (!agentId) {
      toast.error("Select an available agent first.");
      return;
    }
    try {
      const res = await assignTicket({ ticketId, agentId }).unwrap();
      toast.success(res?.message || "Assigned escalated ticket to agent.");
    } catch (err) {
      toast.error(err?.data?.message || "Assignment failed.");
    }
  };

  const handleReturn = async (ticketId) => {
    try {
      const res = await returnTicket({
        ticketId,
        agentId: reassignDraft[ticketId] || undefined,
        reason: "Returned to agent by Admin review",
      }).unwrap();
      toast.success(res?.message || "Ticket returned to agent.");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to return ticket.");
    }
  };

  const handleResolve = async (ticketId, status) => {
    try {
      const res = await resolveEscalation({
        ticketId,
        status,
        reason: `Admin marked escalation as ${status}`,
      }).unwrap();
      toast.success(res?.message || `Ticket marked as ${status}.`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update escalation.");
    }
  };

  return (
    <section
      className="crm-card rounded-3xl border bg-white p-5 sm:p-6 space-y-5"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-brand-900 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-600" />
            Ticket Escalation & Transfer Management
          </h2>
          <p className="mt-1 text-sm text-neutral-500">
            Review escalated tickets, inspect full transfer chains, reassign agents, return tickets, or close.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            { id: "all", label: "All Records" },
            { id: "awaiting", label: "Awaiting Review" },
            { id: "pending", label: "Pending" },
            { id: "transfers", label: "Agent Transfers" },
            { id: "resolved", label: "Resolved" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3 py-1.5 font-semibold transition ${
                filter === tab.id
                  ? "bg-brand-900 text-white"
                  : "border border-line bg-surface-muted hover:bg-neutral-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Escalation Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: "Total Escalated", value: stats.totalEscalated ?? 0, tone: "text-brand-900" },
          { label: "Pending Escalations", value: stats.pendingEscalations ?? 0, tone: "text-amber-700" },
          { label: "Resolved Escalations", value: stats.resolvedEscalations ?? 0, tone: "text-emerald-700" },
          { label: "Agent Transfers", value: stats.agentTransfersCount ?? 0, tone: "text-indigo-700" },
          { label: "Awaiting Review", value: stats.awaitingAdminReview ?? 0, tone: "text-rose-700" },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border p-3.5"
            style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-muted)" }}
          >
            <p className="text-[11px] font-medium text-neutral-500">{metric.label}</p>
            <p className={`mt-1 text-2xl font-bold ${metric.tone}`}>
              {isLoading ? "—" : metric.value}
            </p>
          </div>
        ))}
      </div>

      {/* Escalations List */}
      {isLoading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-neutral-100" />
      ) : filteredTickets.length === 0 ? (
        <p className="py-8 text-center text-xs text-neutral-500 border border-dashed border-line rounded-2xl">
          No escalation or transfer records in this view.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="bg-surface-muted text-neutral-500">
              <tr>
                <th className="rounded-l-xl px-3.5 py-3 font-semibold">Ticket</th>
                <th className="px-3.5 py-3 font-semibold">Escalated / Original Owner</th>
                <th className="px-3.5 py-3 font-semibold">Reason & Priority</th>
                <th className="px-3.5 py-3 font-semibold">Reassign Agent</th>
                <th className="rounded-r-xl px-3.5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredTickets.map((t) => {
                const isClosed = ["resolved", "closed"].includes(String(t.Status || "").toLowerCase());
                return (
                  <tr key={t._id} className="hover:bg-surface-muted/50">
                    <td className="px-3.5 py-3">
                      <Link
                        to={`/admin/tickets/${t._id}`}
                        className="font-bold text-brand-700 hover:underline inline-flex items-center gap-1"
                      >
                        {t.TicketNumber || String(t._id).slice(-6)}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      <p className="font-medium text-neutral-800 line-clamp-1 max-w-[200px]">
                        {t.Subject}
                      </p>
                      <span className="inline-block mt-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        {t.EscalationStatus || "TRANSFERRED"}
                      </span>
                    </td>

                    <td className="px-3.5 py-3 space-y-0.5">
                      <p>
                        <span className="opacity-65">Escalated By:</span>{" "}
                        <strong>{t.EscalatedBy?.Name || t.EscalatedBy?.Email || "—"}</strong>
                      </p>
                      <p>
                        <span className="opacity-65">Original:</span>{" "}
                        {t.OriginalAssignedTo?.Name || t.OriginalAssignedTo?.Email || "—"}
                      </p>
                      <p>
                        <span className="opacity-65">Current:</span>{" "}
                        {t.AssignedTo?.Name || t.AssignedTo?.Email || "Admin Queue"}
                      </p>
                    </td>

                    <td className="px-3.5 py-3 max-w-[240px]">
                      <p className="font-semibold line-clamp-1">
                        {t.EscalationReason || t.latestEvent?.reason || "Transferred ticket"}
                      </p>
                      <p className="text-[11px] opacity-70 capitalize">
                        Priority: {t.Priority} · Transfers: {t.TransferCount || 0}
                      </p>
                    </td>

                    <td className="px-3.5 py-3">
                      {!isClosed ? (
                        <div className="flex items-center gap-1.5">
                          <select
                            value={reassignDraft[t._id] || ""}
                            onChange={(e) =>
                              setReassignDraft((prev) => ({ ...prev, [t._id]: e.target.value }))
                            }
                            className="rounded-xl border px-2.5 py-1.5 bg-surface max-w-[160px]"
                            style={{ borderColor: "var(--line)" }}
                          >
                            <option value="">Select Agent...</option>
                            {agents
                              .filter((a) => a.Status !== false)
                              .map((a) => (
                                <option
                                  key={a._id}
                                  value={String(a._id)}
                                  disabled={a.availability?.eligibleForTickets === false}
                                >
                                  {a.Name || a.Email}
                                  {a.availability?.state ? ` (${a.availability.state})` : ""}
                                </option>
                              ))}
                          </select>
                          <button
                            type="button"
                            disabled={assigning || !reassignDraft[t._id]}
                            onClick={() => handleAssign(t._id)}
                            className="rounded-lg bg-brand-700 px-2.5 py-1.5 font-semibold text-white disabled:opacity-45"
                          >
                            Assign
                          </button>
                        </div>
                      ) : (
                        <span className="opacity-60">Closed / Resolved</span>
                      )}
                    </td>

                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setChainTicketId(t._id)}
                          className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-medium hover:bg-surface-muted"
                          style={{ borderColor: "var(--line)" }}
                        >
                          <GitCommitHorizontal className="h-3 w-3" /> Chain ({t.historyCount || 0})
                        </button>

                        {!isClosed && (t.EscalatedBy || t.OriginalAssignedTo) && (
                          <button
                            type="button"
                            disabled={returning}
                            onClick={() => handleReturn(t._id)}
                            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-medium hover:bg-surface-muted"
                            style={{ borderColor: "var(--line)" }}
                          >
                            <RotateCcw className="h-3 w-3" /> Return
                          </button>
                        )}

                        {!isClosed && (
                          <button
                            type="button"
                            disabled={resolving}
                            onClick={() => handleResolve(t._id, "resolved")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Resolve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Full Chain Modal */}
      {chainTicketId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 space-y-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <ArrowRightLeft className="h-4 w-4 text-brand-700" />
                  Escalation Chain {chainData?.ticket?.TicketNumber || ""}
                </h3>
                <p className="text-xs opacity-70">{chainData?.ticket?.Subject || ""}</p>
              </div>
              <button
                type="button"
                onClick={() => setChainTicketId(null)}
                className="rounded-lg p-1.5 hover:bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <EscalationTimeline
              timeline={chainData?.timeline || []}
              isLoading={loadingChain}
            />
          </div>
        </div>
      )}
    </section>
  );
}
