import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Ticket,
  UserCheck,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import { useGetTicketByIdQuery } from "../../services/RTK/ticketApi";
import {
  useAssignTicketMutation,
  useGetAgentListQuery,
} from "../../services/RTK/adminApi";
import {
  useAdminResolveEscalationMutation,
  useGetTicketEscalationHistoryQuery,
  useReturnTicketToAgentMutation,
} from "../../services/RTK/ticketTransferApi";
import EscalationTimeline from "../../components/tickets/EscalationTimeline";

const statusBadge = {
  open: "bg-sky-50 text-sky-700 ring-sky-200",
  in_progress: "bg-amber-50 text-amber-700 ring-amber-200",
  "in progress": "bg-amber-50 text-amber-700 ring-amber-200",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  closed: "bg-neutral-100 text-neutral-600 ring-neutral-200",
};

const priorityBadge = {
  low: "bg-neutral-100 text-neutral-700",
  medium: "bg-sky-50 text-sky-700",
  high: "bg-orange-50 text-orange-700",
  urgent: "bg-red-50 text-red-700",
};

export default function AdminTicketDetails() {
  const { ticketId } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, isError, error, refetch, isFetching } =
    useGetTicketByIdQuery(ticketId, { skip: !ticketId });
  const { data: historyData, isLoading: loadingHistory, refetch: refetchHistory } =
    useGetTicketEscalationHistoryQuery(ticketId, { skip: !ticketId });
  const { data: agentListData } = useGetAgentListQuery();
  const [assignTicket, { isLoading: assigning }] = useAssignTicketMutation();
  const [returnTicket, { isLoading: returning }] = useReturnTicketToAgentMutation();
  const [resolveEscalation, { isLoading: resolving }] = useAdminResolveEscalationMutation();
  const [selectedAgentId, setSelectedAgentId] = useState("");

  const ticket = data?.ticket || data?.data?.ticket || null;
  const agents = Array.isArray(agentListData?.agents) ? agentListData.agents : [];
  const messages = Array.isArray(ticket?.Messages) ? ticket.Messages : [];

  const rawStatus = String(ticket?.Status || ticket?.status || "open")
    .toLowerCase()
    .trim();
  const rawPriority = String(ticket?.Priority || ticket?.priority || "medium")
    .toLowerCase()
    .trim();
  const isTerminal = ["resolved", "closed"].includes(rawStatus);

  const currentAssignedId =
    typeof ticket?.AssignedTo === "object"
      ? ticket?.AssignedTo?._id
      : ticket?.AssignedTo || "";

  const matchedAgent = agents.find(
    (a) => String(a._id) === String(currentAssignedId)
  );

  const handleAssign = async () => {
    const targetId = selectedAgentId || currentAssignedId;
    if (!ticketId || !targetId) {
      toast.error("Select an available agent first.");
      return;
    }
    try {
      const res = await assignTicket({ ticketId, agentId: targetId }).unwrap();
      toast.success(res?.message || "Ticket assigned successfully.");
      setSelectedAgentId("");
      refetch();
      refetchHistory();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to assign ticket.");
    }
  };

  const handleReturnToAgent = async () => {
    try {
      const res = await returnTicket({
        ticketId,
        agentId: selectedAgentId || undefined,
        reason: "Returned to agent by Admin",
      }).unwrap();
      toast.success(res?.message || "Ticket returned to agent.");
      refetch();
      refetchHistory();
    } catch (err) {
      toast.error(err?.data?.message || "Could not return ticket.");
    }
  };

  const handleAdminStatus = async (status) => {
    try {
      const res = await resolveEscalation({
        ticketId,
        status,
        reason: `Admin marked escalated ticket as ${status}`,
      }).unwrap();
      toast.success(res?.message || `Ticket ${status}.`);
      refetch();
      refetchHistory();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update ticket.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center gap-3 text-sm opacity-75">
        <RefreshCw className="h-5 w-5 animate-spin text-brand-600" />
        Loading ticket details...
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
        <p className="font-semibold text-red-900">Unable to load ticket</p>
        <p className="text-sm text-red-700">
          {error?.data?.message || "Ticket not found or inaccessible."}
        </p>
        <button
          type="button"
          onClick={() => navigate("/admin/tickets")}
          className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-5 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to All Tickets
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold hover:bg-surface-muted"
          style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)" }}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold hover:bg-surface-muted"
          style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)" }}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Main Ticket Summary */}
      <div
        className="crm-card rounded-3xl border p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600/10 px-3 py-1 text-xs font-bold text-brand-700">
                <Ticket className="h-3.5 w-3.5" />
                {ticket.TicketNumber || ticket._id}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                  statusBadge[rawStatus] || "bg-neutral-100 text-neutral-600 ring-neutral-200"
                }`}
              >
                <Clock className="h-3 w-3" />
                {rawStatus.replace(/[_-]+/g, " ")}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                  priorityBadge[rawPriority] || "bg-neutral-100 text-neutral-600"
                }`}
              >
                {rawPriority} priority
              </span>
            </div>

            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {ticket.Subject || "Untitled Ticket"}
            </h1>
          </div>

          <div className="text-xs opacity-75 space-y-1">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              Created: {ticket.createdAt ? new Date(ticket.createdAt).toLocaleString() : "—"}
            </div>
            {ticket.updatedAt && (
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Updated: {new Date(ticket.updatedAt).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        <div
          className="rounded-2xl border p-4 text-sm leading-6 whitespace-pre-wrap"
          style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-muted)" }}
        >
          {ticket.Description || "No description provided."}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div
            className="rounded-2xl border p-4 space-y-1.5 text-xs"
            style={{ borderColor: "var(--line)" }}
          >
            <p className="font-semibold uppercase tracking-wider opacity-60">Requester</p>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <UserRound className="h-4 w-4 text-brand-600" />
              {ticket.RequesterEmail || "Customer Account"}
            </p>
            {ticket.RequesterEmail && (
              <p className="flex items-center gap-2 opacity-75">
                <Mail className="h-3.5 w-3.5" />
                {ticket.RequesterEmail}
              </p>
            )}
          </div>

          <div
            className="rounded-2xl border p-4 space-y-2 text-xs"
            style={{ borderColor: "var(--line)" }}
          >
            <p className="font-semibold uppercase tracking-wider opacity-60">
              Assigned Agent
            </p>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <UserCheck className="h-4 w-4 text-brand-600" />
              {matchedAgent
                ? `${matchedAgent.Name || matchedAgent.Email}`
                : currentAssignedId
                ? "Assigned Agent"
                : "Unassigned"}
            </p>

            {!isTerminal && agents.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <select
                  value={selectedAgentId || (currentAssignedId ? String(currentAssignedId) : "")}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="flex-1 min-w-[180px] rounded-xl border px-3 py-2 text-xs bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  <option value="" disabled>
                    Select Agent...
                  </option>
                  {agents
                    .filter((a) => a.Status !== false)
                    .map((a) => {
                      const state = a.availability?.state
                        ? ` (${a.availability.state.replace(/_/g, " ")})`
                        : "";
                      return (
                        <option
                          key={a._id}
                          value={String(a._id)}
                          disabled={a.availability?.eligibleForTickets === false}
                        >
                          {a.Name || a.Email}
                          {state}
                        </option>
                      );
                    })}
                </select>
                <button
                  type="button"
                  disabled={assigning}
                  onClick={handleAssign}
                  className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {assigning ? "Saving..." : currentAssignedId ? "Reassign" : "Assign"}
                </button>
              </div>
            )}

            {!isTerminal && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
                {(ticket.EscalatedBy || ticket.EscalationStatus === "ESCALATED_TO_ADMIN") && (
                  <button
                    type="button"
                    disabled={returning}
                    onClick={handleReturnToAgent}
                    className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:bg-surface-muted disabled:opacity-50"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {returning ? "Returning..." : "Return to Agent"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={resolving}
                  onClick={() => handleAdminStatus("resolved")}
                  className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Mark Resolved
                </button>
                <button
                  type="button"
                  disabled={resolving}
                  onClick={() => handleAdminStatus("closed")}
                  className="rounded-xl border px-3 py-1.5 text-xs font-semibold hover:bg-surface-muted disabled:opacity-50"
                  style={{ borderColor: "var(--line)" }}
                >
                  Close Ticket
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Complete Escalation & Transfer Chain */}
      <div
        className="crm-card rounded-3xl border p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-brand-600" />
              Complete Escalation & Ownership History
            </h2>
            <p className="text-xs opacity-70">
              Full append-only ownership chain, reasons, and internal notes
            </p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800">
            Escalation: {ticket.EscalationStatus || "NONE"}
          </span>
        </div>

        <EscalationTimeline
          timeline={historyData?.timeline || []}
          isLoading={loadingHistory}
        />
      </div>

      {/* Conversation Thread */}
      <div
        className="crm-card rounded-3xl border p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-bold">Ticket Thread ({messages.length})</h2>
          </div>
        </div>

        {messages.length === 0 ? (
          <p className="py-8 text-center text-xs opacity-65">
            No replies recorded on this ticket yet.
          </p>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg._id}
                className="rounded-2xl border p-3.5 text-sm space-y-1"
                style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-muted)" }}
              >
                <div className="flex items-center justify-between text-xs opacity-70">
                  <span className="font-semibold capitalize">
                    {msg.SenderRole || msg.senderRole || "Participant"}
                  </span>
                  <span>
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ""}
                  </span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">
                  {msg.Message || msg.message || msg.Body || ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
