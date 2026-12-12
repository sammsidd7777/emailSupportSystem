import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  Send,
  RefreshCw,
  MessageSquare,
  Clock3,
  UserRound,
  AlertCircle,
  CheckCircle2,
  Ticket,
  CalendarDays,
  ShieldCheck,
  Headphones,
  ChevronDown,
  X,
  MessageSquarePlus,
} from "lucide-react";

import {
  useGetAgentTicketByIdQuery,
  useReplyToTicketMutation,
  useUpdateTicketStatusMutation,
} from "../../services/RTK/agentApi";
import { useGetTicketCollaborationQuery } from "../../services/RTK/internalChatApi";
import { useGetTicketEscalationHistoryQuery } from "../../services/RTK/ticketTransferApi";
import DiscussTicketModal from "../../components/internalChat/DiscussTicketModal";
import EscalationTimeline from "../../components/tickets/EscalationTimeline";
import TransferTicketModal from "../../components/tickets/TransferTicketModal";
import EscalateToAdminModal from "../../components/tickets/EscalateToAdminModal";

/* ------------------------------------------------------------------ */
/* Style tokens                                                        */
/* ------------------------------------------------------------------ */
const glass = "border border-white/80 bg-white/70 backdrop-blur";
const blackBtn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400";
const whiteBtn =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/80 bg-white/80 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40 disabled:opacity-60";

const statusPill = {
  open: "bg-sky-200 text-sky-900",
  in_progress: "bg-orange-200 text-orange-900",
  progress: "bg-orange-200 text-orange-900",
  resolved: "bg-emerald-200 text-emerald-900",
  closed: "bg-neutral-200 text-neutral-700",
};

const priorityPill = {
  low: "bg-neutral-100 text-neutral-600",
  medium: "bg-sky-100 text-sky-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

export default function AgentTicketDetails() {
  const { ticketId } = useParams();
  const navigate = useNavigate();

  const [message, setMessage] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [discussOpen, setDiscussOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);

  const { data, isLoading, isError, refetch, isFetching } =
    useGetAgentTicketByIdQuery(ticketId, { skip: !ticketId });
  const { data: collabData } = useGetTicketCollaborationQuery(ticketId, {
    skip: !ticketId,
  });
  const {
    data: historyData,
    isLoading: loadingHistory,
    refetch: refetchHistory,
  } = useGetTicketEscalationHistoryQuery(ticketId, { skip: !ticketId });

  const isCurrentOwner = data?.isCurrentOwner !== false;

  const [replyToTicket, { isLoading: sending }] = useReplyToTicketMutation();
  const [updateTicketStatus, { isLoading: updatingStatus }] =
    useUpdateTicketStatusMutation();

  // Support API response wrappers
  const ticket =
    data?.ticket || data?.data?.ticket || data?.data?.data?.ticket || null;

  // Messages are nested in the TICKETMESSAGE document
  const rawMessages = ticket?.Messages;
  const messages = Array.isArray(rawMessages)
    ? rawMessages
    : Array.isArray(rawMessages?.Messages)
      ? rawMessages.Messages
      : [];

  const currentStatus = String(ticket?.Status || ticket?.status || "open")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

  const currentPriority = ticket?.Priority || ticket?.priority || "low";
  const isClosed = ["resolved", "closed"].includes(currentStatus);

  const requester =
    ticket?.RequesterEmail ||
    ticket?.requesterEmail ||
    ticket?.RequesterId?.Email ||
    ticket?.RequesterId?.Name ||
    ticket?.requesterId?.email ||
    ticket?.requester?.email ||
    "Customer";

  const showFeedback = (type, text) => setFeedback({ type, text });

  const handleReply = async (e) => {
    e.preventDefault();

    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      showFeedback("error", "Please enter a reply.");
      return;
    }

    try {
      await replyToTicket({
        ticketId,
        ticketNumber: ticket.TicketNumber,
        message: trimmedMessage,
      }).unwrap();

      setMessage("");
      showFeedback("success", "Reply sent successfully.");
      await refetch();
    } catch (error) {
      showFeedback("error", error?.data?.message || "Failed to send reply.");
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();

    if (!newStatus || newStatus === currentStatus) {
      showFeedback("error", "Please select a different status.");
      return;
    }

    try {
      await updateTicketStatus({ ticketId, status: newStatus }).unwrap();

      setNewStatus("");
      showFeedback("success", "Ticket status updated successfully.");
      await refetch();
    } catch (error) {
      showFeedback(
        "error",
        error?.data?.message ||
          error?.data?.error ||
          "Failed to update ticket status."
      );
    }
  };

  const formatStatus = (status) =>
    String(status || "open")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

  const formatDate = (date) => {
    if (!date) return "Date unavailable";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "Date unavailable";

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  /* ------------------------------ loading ---------------------------- */
  if (isLoading) {
    return (
      <div className="animate-pulse space-y-5">
        <div className="h-12 w-44 rounded-full bg-white/60" />
        <div className="h-72 rounded-[28px] bg-white/60" />
        <div className="h-96 rounded-[28px] bg-white/60" />
      </div>
    );
  }

  /* ------------------------------- error ----------------------------- */
  if (isError || !ticket?._id) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className={`w-full max-w-md rounded-[28px] ${glass} p-8 text-center`}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-500">
            <AlertCircle size={30} />
          </div>

          <h2 className="mt-5 text-xl font-medium">Unable to load ticket</h2>
          <p className="mt-2 text-sm leading-6 text-neutral-500">
            The ticket may not exist, or you may not have permission to access it.
          </p>

          <div className="mt-6 flex justify-center gap-3">
            <button type="button" onClick={() => refetch()} className={whiteBtn}>
              Retry
            </button>
            <button
              type="button"
              onClick={() => navigate("/agent/my-tickets")}
              className={blackBtn}
            >
              Back to Tickets
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------- page ------------------------------ */
  return (
    <div className="min-w-0 space-y-6">
      {/* Top actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/agent/my-tickets")}
          className={whiteBtn}
        >
          <ArrowLeft size={16} />
          <span className="hidden sm:inline">Back to My Tickets</span>
          <span className="sm:hidden">Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {collabData?.hasAccess && collabData?.conversation?._id && (
            <button
              type="button"
              onClick={() =>
                navigate(`/agent/internal-chat?conversationId=${collabData.conversation._id}`)
              }
              className={whiteBtn}
            >
              <MessageSquare size={15} />
              <span>Open Collaboration Chat</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDiscussOpen(true)}
            className={whiteBtn}
          >
            <MessageSquarePlus size={15} />
            <span>Discuss with Agent</span>
          </button>

          {isCurrentOwner && !isClosed && ticket.EscalationStatus !== "ESCALATED_TO_ADMIN" && (
            <>
              <button
                type="button"
                onClick={() => setTransferOpen(true)}
                className={whiteBtn}
              >
                <ArrowRightLeft size={15} />
                <span>Transfer Ticket</span>
              </button>

              <button
                type="button"
                onClick={() => setEscalateOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-3 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
              >
                <AlertTriangle size={15} />
                <span>Escalate to Admin</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              refetch();
              refetchHistory();
            }}
            disabled={isFetching}
            className={blackBtn}
          >
            <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
            {isFetching ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Ticket overview */}
      <section className="overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-br from-[#fdeee6] via-[#f6f2fc] to-[#e2ebfc]">
        <div className="flex flex-col xl:flex-row">
          <div className="min-w-0 flex-1 p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-900 px-4 py-2 text-xs font-medium text-white">
                <Ticket size={14} />#{ticket.TicketNumber || ticket._id}
              </span>

              <span
                className={`rounded-full px-3.5 py-2 text-xs font-medium ${
                  statusPill[currentStatus] || statusPill.closed
                }`}
              >
                {formatStatus(currentStatus)}
              </span>

              <span
                className={`rounded-full px-3.5 py-2 text-xs font-medium ${
                  priorityPill[String(currentPriority).toLowerCase()] ||
                  priorityPill.low
                }`}
              >
                {formatStatus(currentPriority)} Priority
              </span>
            </div>

            <h1 className="mt-6 break-words text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              {ticket.Subject || ticket.subject || "Untitled ticket"}
            </h1>

            <p className="mt-4 max-w-2xl whitespace-pre-wrap break-words text-sm leading-7 text-neutral-600 sm:text-base">
              {ticket.Description ||
                ticket.description ||
                "No description provided."}
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <div className="flex min-w-0 items-center gap-3 rounded-3xl border border-white/80 bg-white/70 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-neutral-600">
                  <CalendarDays size={17} strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-neutral-400">Created on</p>
                  <p className="mt-0.5 break-words text-sm font-medium">
                    {formatDate(ticket.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-3 rounded-3xl border border-white/80 bg-white/70 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-neutral-600">
                  <UserRound size={17} strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-neutral-400">Requested by</p>
                  <p className="mt-0.5 break-words text-sm font-medium">
                    {requester}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Manage status */}
          <aside className="flex w-full flex-col p-3 sm:p-4 xl:w-[340px] xl:shrink-0">
            <div className="flex h-full flex-col rounded-3xl border border-white/80 bg-white/70 p-5 backdrop-blur">
              <p className="text-xs text-neutral-400">Ticket reference</p>
              <p className="mt-1 break-all text-base font-medium">
                {ticket.TicketNumber || ticket._id}
              </p>

              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-900 text-white">
                  <CheckCircle2 size={19} />
                </div>
                <div>
                  <h2 className="text-sm font-medium">Manage status</h2>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    Update ticket progress
                  </p>
                </div>
              </div>

              <form onSubmit={handleStatusUpdate} className="mt-5 space-y-3">
                <label
                  htmlFor="ticket-status"
                  className="block text-xs font-medium text-neutral-600"
                >
                  Ticket status
                </label>

                <div className="relative">
                  <select
                    id="ticket-status"
                    value={newStatus || currentStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    disabled={updatingStatus}
                    className="w-full appearance-none rounded-full border border-white/80 bg-white py-3 pl-4 pr-10 text-sm font-medium text-neutral-700 outline-none focus:border-black/30 focus:ring-4 focus:ring-black/5 disabled:opacity-60"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                  <ChevronDown
                    size={15}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    !isCurrentOwner || updatingStatus || !newStatus || newStatus === currentStatus
                  }
                  className={`${blackBtn} w-full`}
                >
                  {updatingStatus ? (
                    <RefreshCw size={15} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={15} />
                  )}
                  {updatingStatus ? "Updating..." : "Update Status"}
                </button>
              </form>

              <div className="mt-auto pt-5">
                <div className="flex items-start gap-2 border-t border-black/5 pt-4 text-xs leading-5 text-neutral-500">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0" />
                  Changes are saved to your ticket record.
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Feedback */}
      {feedback.text && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-3xl border p-4 ${
            feedback.type === "success"
              ? "border-emerald-200 bg-[#e3f5e7] text-emerald-800"
              : "border-red-200 bg-[#fdeceb] text-red-700"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={20} className="shrink-0" />
          ) : (
            <AlertCircle size={20} className="shrink-0" />
          )}

          <p className="flex-1 text-sm font-medium">{feedback.text}</p>

          <button
            type="button"
            onClick={() => setFeedback({ type: "", text: "" })}
            className="rounded-full p-1 hover:bg-black/5"
            aria-label="Dismiss message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Conversation */}
      <section className="overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-b from-white/80 to-white/40">
        <div className="flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-900 text-white">
              <MessageSquare size={20} />
            </div>
            <div>
              <h2 className="text-2xl font-medium tracking-tight">
                Conversation
              </h2>
              <p className="mt-0.5 text-sm text-neutral-500">
                Customer and support messages
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/80 bg-white/80 px-4 py-2 text-xs font-medium text-neutral-700">
            <MessageSquare size={14} />
            {messages.length} {messages.length === 1 ? "message" : "messages"}
          </span>
        </div>

        <div className="max-h-[650px] min-h-64 space-y-6 overflow-y-auto px-4 pb-6 sm:px-7">
          {messages.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center rounded-3xl border border-dashed border-black/15 bg-white/50 px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fdebe0] text-neutral-700">
                <MessageSquare size={24} />
              </div>
              <h3 className="mt-4 font-medium">No messages yet</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-neutral-500">
                Start the conversation by sending a helpful reply to the customer.
              </p>
            </div>
          ) : (
            messages.map((item, index) => {
              const role = String(item.SenderRole || "")
                .toLowerCase()
                .replace(/[\s_-]/g, "");

              const isAgent = ["supportagent", "agent", "admin"].includes(role);

              const senderName =
                item.SenderEmail ||
                item.SenderId?.Email ||
                item.SenderId?.Name ||
                (isAgent ? "Support Agent" : "Customer");

              const body =
                item.Body || item.message || item.text || item.content || "";

              return (
                <div
                  key={item._id || `${item.createdAt || "message"}-${index}`}
                  className={`flex items-end gap-3 ${
                    isAgent ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isAgent && (
                    <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-neutral-500 sm:flex">
                      <UserRound size={17} />
                    </div>
                  )}

                  <div
                    className={`flex min-w-0 max-w-[90%] flex-col sm:max-w-[75%] ${
                      isAgent ? "items-end" : "items-start"
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2 px-1">
                      <span className="text-xs font-medium text-neutral-800">
                        {senderName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                        <Clock3 size={11} />
                        {formatDate(item.createdAt)}
                      </span>
                    </div>

                    <div
                      className={`rounded-3xl px-5 py-3.5 ${
                        isAgent
                          ? "rounded-br-lg bg-brand-900 text-white"
                          : "rounded-bl-lg border border-white/80 bg-white text-neutral-800"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm leading-6">
                        {body}
                      </p>
                    </div>
                  </div>

                  {isAgent && (
                    <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-900 text-white sm:flex">
                      <Headphones size={16} />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Reply composer */}
        <div className="border-t border-white/80 bg-white/40 p-4 sm:p-7">
          {!isCurrentOwner ? (
            <div className="flex items-start gap-3 rounded-3xl bg-amber-50 p-5 text-amber-900">
              <AlertCircle size={20} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Read-Only History View</p>
                <p className="mt-1 text-sm leading-6 opacity-85">
                  This ticket is currently {ticket.EscalationStatus === "ESCALATED_TO_ADMIN" ? "escalated to Admin" : "assigned to another owner"}. You can inspect its full timeline below, while replies and status updates are restricted to the current owner.
                </p>
              </div>
            </div>
          ) : isClosed ? (
            <div className="flex items-start gap-3 rounded-3xl bg-[#fdebe0] p-5 text-orange-900">
              <AlertCircle size={20} />
              <div>
                <p className="font-medium">
                  This ticket is {formatStatus(currentStatus)}.
                </p>
                <p className="mt-1 text-sm leading-6 text-orange-800/80">
                  Replies are disabled for resolved or closed tickets.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReply}>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-neutral-700">
                  <Headphones size={18} />
                </div>
                <div>
                  <label
                    htmlFor="agent-reply"
                    className="block text-sm font-medium"
                  >
                    Write a reply
                  </label>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    Your response will be added to the conversation.
                  </p>
                </div>
              </div>

              <textarea
                id="agent-reply"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message to the customer..."
                disabled={sending}
                className="w-full resize-y rounded-3xl border border-white/80 bg-white/90 p-4 text-sm leading-6 outline-none placeholder:text-neutral-400 focus:border-black/30 focus:ring-4 focus:ring-black/5 disabled:opacity-60"
              />

              <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-xs leading-5 text-neutral-500">
                  Be clear, professional and helpful.
                </p>
                <button
                  type="submit"
                  disabled={sending || !message.trim()}
                  className={blackBtn}
                >
                  {sending ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {sending ? "Sending reply..." : "Send Reply"}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Escalation & Transfer History Chain */}
      <section className={`rounded-[28px] ${glass} p-5 sm:p-8 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-brand-700" />
              Escalation & Ownership History Chain
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Permanent chronological record of every transfer, escalation, and status update.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-white px-3 py-1 font-medium border border-line">
              Original Owner: {historyData?.ticket?.OriginalAssignedTo?.Name || ticket.AssignedTo?.Name || "—"}
            </span>
            <span className="rounded-full bg-white px-3 py-1 font-medium border border-line">
              Current Owner: {ticket.EscalationStatus === "ESCALATED_TO_ADMIN" ? "Admin Queue" : ticket.AssignedTo?.Name || "Unassigned"}
            </span>
            <span className="rounded-full bg-brand-900 text-white px-3 py-1 font-semibold">
              {ticket.EscalationStatus || "NONE"}
            </span>
          </div>
        </div>

        <EscalationTimeline
          timeline={historyData?.timeline || []}
          isLoading={loadingHistory}
        />
      </section>

      <DiscussTicketModal
        open={discussOpen}
        ticket={ticket}
        onClose={() => setDiscussOpen(false)}
      />

      <TransferTicketModal
        open={transferOpen}
        ticket={ticket}
        onClose={() => setTransferOpen(false)}
        onTransferred={() => {
          refetch();
          refetchHistory();
        }}
      />

      <EscalateToAdminModal
        open={escalateOpen}
        ticket={ticket}
        onClose={() => setEscalateOpen(false)}
        onEscalated={() => {
          refetch();
          refetchHistory();
        }}
      />
    </div>
  );
}