import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  UserRoundPlus,
  RefreshCw,
  Ticket,
  AlertCircle,
  CheckCircle2,
  Zap,
  X,
  CheckSquare,
} from "lucide-react";

import {
  useUnassignTicketListQuery,
  useBulkAssignTicketsMutation,
  useAutoAssignTicketsMutation,
} from "../../services/RTK/ticketApi";
import {
  useAssignTicketMutation,
  useGetAgentListQuery,
} from "../../services/RTK/adminApi";

export default function UnassignedTickets() {
  const navigate = useNavigate();

  // UI states
  const [selectedAgents, setSelectedAgents] = useState({});
  const [assigningId, setAssigningId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("all");

  // Bulk assignment state
  const [selectedTickets, setSelectedTickets] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState("");
  const [bulkMessage, setBulkMessage] = useState("");
  const [bulkMessageType, setBulkMessageType] = useState("");

  // Ticket list API
  const {
    data: ticketData,
    isLoading: loadingTickets,
    isFetching,
    isError,
    error: queryError,
    refetch: refetchTickets,
  } = useUnassignTicketListQuery();

  // Support agents API
  const {
    data: agentData,
    isLoading: loadingAgents,
    isFetching: fetchingAgents,
    isError: agentError,
    error: agentQueryError,
    refetch: refetchAgents,
  } = useGetAgentListQuery();

  // Assignment mutations
  const [assignTicket] = useAssignTicketMutation();
  const [bulkAssignTickets, { isLoading: isBulkAssigning }] =
    useBulkAssignTicketsMutation();
  const [autoAssignTickets, { isLoading: isAutoAssigning }] =
    useAutoAssignTicketsMutation();

  // Normalize ticket response
  const tickets = Array.isArray(ticketData?.unAssinTicket)
    ? ticketData.unAssinTicket
    : Array.isArray(ticketData?.data?.unAssinTicket)
      ? ticketData.data.unAssinTicket
      : Array.isArray(ticketData?.tickets)
        ? ticketData.tickets
        : Array.isArray(ticketData?.data?.tickets)
          ? ticketData.data.tickets
          : Array.isArray(ticketData?.data)
            ? ticketData.data
            : Array.isArray(ticketData)
              ? ticketData
              : [];

  // Normalize agent response
  const agents = Array.isArray(agentData?.agents)
    ? agentData.agents
    : Array.isArray(agentData?.data?.agents)
      ? agentData.data.agents
      : Array.isArray(agentData?.data)
        ? agentData.data
        : Array.isArray(agentData)
          ? agentData
          : [];

  // Refresh tickets and agents
  const handleRefresh = async () => {
    setError("");
    setSuccess("");

    try {
      await Promise.all([
        refetchTickets().unwrap(),
        refetchAgents().unwrap(),
      ]);
    } catch (err) {
      setError(
        err?.data?.message ||
          "Unable to refresh tickets or agents."
      );
    }
  };

  // Handle agent selection separately for each ticket
  const handleAgentChange = (ticketId, agentId) => {
    setSelectedAgents((prev) => ({
      ...prev,
      [ticketId]: agentId,
    }));

    setError("");
    setSuccess("");
  };

  // Assign selected agent to a ticket
  const assignTickets = async (ticketId) => {
    const agentId = selectedAgents[ticketId];

    if (!ticketId) {
      setError("Ticket ID is missing.");
      setSuccess("");
      return;
    }

    if (!agentId) {
      setError("Please select a support agent first.");
      setSuccess("");
      return;
    }

    try {
      setAssigningId(ticketId);
      setError("");
      setSuccess("");

      // Verify exact IDs before API request
      console.log("Assign ticket payload:", {
        ticketId,
        agentId,
      });

      const res = await assignTicket({
        ticketId,
        agentId,
      }).unwrap();

      setSuccess(
        res?.message || "Ticket assigned successfully."
      );

      // Clear selected agent for this ticket
      setSelectedAgents((prev) => {
        const updated = { ...prev };
        delete updated[ticketId];
        return updated;
      });

      // Refresh unassigned ticket list
      await refetchTickets().unwrap();
    } catch (err) {
      console.error("Ticket assignment failed:", err);

      setError(
        err?.data?.message ||
          err?.data?.error ||
          err?.error ||
          err?.message ||
          "Ticket assignment failed."
      );
    } finally {
      setAssigningId(null);
    }
  };

  // Search and priority filtering
  const filteredTickets = tickets.filter((ticket) => {
    const query = search.toLowerCase().trim();

    const ticketNumber = String(
      ticket.ticketNumber ||
        ticket.TicketNumber ||
        ticket._id ||
        ""
    );

    const subject = String(
      ticket.subject || ticket.Subject || ""
    );

    const requesterEmail = String(
      ticket.requesterEmail ||
        ticket.RequesterEmail ||
        ticket.requesterId?.email ||
        ticket.RequesterId?.Email ||
        ""
    );

    const ticketPriority = String(
      ticket.priority || ticket.Priority || "medium"
    ).toLowerCase();

    const matchesSearch =
      ticketNumber.toLowerCase().includes(query) ||
      subject.toLowerCase().includes(query) ||
      requesterEmail.toLowerCase().includes(query);

    const matchesPriority =
      priority === "all" || ticketPriority === priority;

    return matchesSearch && matchesPriority;
  });



  // Show bulk assignment feedback
  const showBulkMessage = (message, type = "success") => {
    setBulkMessage(message);
    setBulkMessageType(type);
  };

  // Select or unselect one ticket
  const handleSelectTicket = (ticketId) => {
    setBulkMessage("");
    setSelectedTickets((previous) =>
      previous.includes(ticketId)
        ? previous.filter((id) => id !== ticketId)
        : [...previous, ticketId]
    );
  };

  // Select or unselect all currently filtered tickets
  const handleSelectAll = () => {
    setBulkMessage("");
    const filteredIds = filteredTickets.map((ticket) => ticket._id).filter(Boolean);
    const allSelected =
      filteredIds.length > 0 &&
      filteredIds.every((id) => selectedTickets.includes(id));

    setSelectedTickets((previous) =>
      allSelected
        ? previous.filter((id) => !filteredIds.includes(id))
        : [...new Set([...previous, ...filteredIds])]
    );
  };

  const handleClearSelection = () => {
    setSelectedTickets([]);
    setSelectedAgent("");
    setBulkMessage("");
  };

  const handleBulkAssign = async () => {
    if (!selectedTickets.length) {
      showBulkMessage("Please select at least one ticket.", "error");
      return;
    }
    if (!selectedAgent) {
      showBulkMessage("Please select a support agent.", "error");
      return;
    }

    try {
      const result = await bulkAssignTickets({
        ticketIds: selectedTickets,
        agentId: selectedAgent,
      }).unwrap();

      showBulkMessage(result?.message || "Selected tickets assigned successfully.");
      setSelectedTickets([]);
      setSelectedAgent("");
      await refetchTickets().unwrap();
    } catch (err) {
      showBulkMessage(
        err?.data?.message || err?.data?.error || err?.message || "Bulk assignment failed.",
        "error"
      );
    }
  };

  const handleAutoAssign = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to automatically assign all unassigned tickets?"
    );
    if (!confirmed) return;

    try {
      const result = await autoAssignTickets().unwrap();
      showBulkMessage(result?.message || "Unassigned tickets distributed successfully.");
      setSelectedTickets([]);
      setSelectedAgent("");
      await refetchTickets().unwrap();
    } catch (err) {
      showBulkMessage(
        err?.data?.message || err?.data?.error || err?.message || "Automatic assignment failed.",
        "error"
      );
    }
  };

  const allFilteredSelected =
    filteredTickets.length > 0 &&
    filteredTickets.every((ticket) => selectedTickets.includes(ticket._id));

  const priorityStyle = {
    low: "bg-neutral-100 text-neutral-600",
    medium: "bg-sky-50 text-sky-700",
    high: "bg-orange-50 text-orange-700",
    urgent: "bg-red-50 text-red-700",
  };

  const urgentCount = tickets.filter(
    (ticket) =>
      String(
        ticket.priority || ticket.Priority || "medium"
      ).toLowerCase() === "urgent"
  ).length;

  const unassignedCount =
    ticketData?.unassignedCount ??
    ticketData?.data?.unassignedCount ??
    tickets.length;

  return (
    <div className="min-h-full">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-brand-900 sm:text-5xl">
              Unassigned Tickets
            </h1>

            <p className="mt-2 text-sm text-neutral-500 sm:text-base">
              Assign pending tickets to the right support agent.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isFetching || fetchingAgents}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-brand-900 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-brand-900/20 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={
                isFetching || fetchingAgents
                  ? "animate-spin"
                  : ""
              }
            />
            Refresh
          </button>
        </div>



        {/* Bulk and automatic assignment */}
        <div className="space-y-4 rounded-3xl bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-semibold text-brand-900">
                <UserRoundPlus size={19} />
                Bulk Ticket Assignment
              </h3>
              <p className="mt-1 text-sm text-neutral-500">
                Select multiple unassigned tickets and assign them to one support agent.
              </p>
            </div>
            <span className="rounded-full bg-brand-600/10 px-4 py-2 text-sm font-semibold text-brand-600">
              {selectedTickets.length} Selected
            </span>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row">
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              disabled={isBulkAssigning || loadingAgents || agents.length === 0}
              className="min-w-0 flex-1 rounded-full border border-neutral-200 bg-surface-muted px-5 py-3 text-sm font-medium text-neutral-700 outline-none transition focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15 disabled:opacity-60"
            >
              <option value="">Select Support Agent</option>
              {agents.map((agent) => {
                const avState = agent.availability?.state
                  ? ` [${agent.availability.state.replace(/_/g, " ")}]`
                  : "";
                return (
                  <option
                    key={agent._id}
                    value={agent._id}
                    disabled={agent.availability?.eligibleForTickets === false}
                  >
                    {agent.Name || agent.name || agent.Email || agent.email || "Support Agent"}
                    {avState}
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={handleBulkAssign}
              disabled={!selectedTickets.length || !selectedAgent || isBulkAssigning || isAutoAssigning}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isBulkAssigning ? <RefreshCw size={17} className="animate-spin" /> : <UserRoundPlus size={17} />}
              {isBulkAssigning ? "Assigning..." : "Assign Selected"}
            </button>

            <button
              type="button"
              onClick={handleAutoAssign}
              disabled={isAutoAssigning || isBulkAssigning || tickets.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-amber-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAutoAssigning ? <RefreshCw size={17} className="animate-spin" /> : <Zap size={17} />}
              {isAutoAssigning ? "Assigning..." : "Auto Assign"}
            </button>
          </div>

          {selectedTickets.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3">
              <p className="text-sm text-neutral-600">
                <CheckSquare size={15} className="mr-1 inline text-brand-600" />
                {selectedTickets.length} ticket(s) selected
              </p>
              <button
                type="button"
                onClick={handleClearSelection}
                className="inline-flex items-center gap-1 text-sm font-semibold text-red-500 hover:text-red-700"
              >
                <X size={15} /> Clear Selection
              </button>
            </div>
          )}

          {bulkMessage && (
            <div className={`flex items-center justify-between gap-3 rounded-xl p-3 text-sm ${
              bulkMessageType === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
            }`}>
              <span>{bulkMessage}</span>
              <button type="button" onClick={() => setBulkMessage("")} aria-label="Dismiss message">
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-800 to-brand-950 p-5 text-white sm:p-6">
            <div className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rounded-full border border-white/10" />

            <div className="flex items-start justify-between gap-3">
              <p className="text-base font-medium">
                Unassigned Tickets
              </p>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-900">
                <Ticket size={20} />
              </span>
            </div>

            <p className="mt-4 text-5xl font-semibold tracking-tight">
              {unassignedCount}
            </p>
          </div>

          <div className="rounded-3xl bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-base font-medium text-brand-900">
                Support Agents
              </p>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600/10 text-brand-600">
                <UserRoundPlus size={20} />
              </span>
            </div>

            <p className="mt-4 text-5xl font-semibold tracking-tight text-brand-900">
              {agents.length}
            </p>
          </div>

          <div className="rounded-3xl bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-base font-medium text-brand-900">
                Urgent Tickets
              </p>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <AlertCircle size={20} />
              </span>
            </div>

            <p className="mt-4 text-5xl font-semibold tracking-tight text-brand-900">
              {urgentCount}
            </p>
          </div>
        </div>

        {/* Error message */}
        {(error || isError || agentError) && (
          <div
            role="alert"
            className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error ||
              queryError?.data?.message ||
              agentQueryError?.data?.message ||
              queryError?.error ||
              agentQueryError?.error ||
              "Unable to load tickets or support agents."}
          </div>
        )}

        {/* Success message */}
        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-3xl border border-brand-600/30 bg-brand-600/10 p-4 text-sm font-medium text-brand-900"
          >
            <CheckCircle2 size={18} className="text-brand-600" />
            {success}
          </div>
        )}

        {/* Search and priority filter */}
        <div className="flex flex-col gap-3 rounded-3xl bg-white p-4 sm:flex-row sm:p-5">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket number, subject, or email..."
              className="w-full rounded-full border border-neutral-200 bg-surface-muted py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-neutral-400 hover:border-brand-600/50 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
            />
          </div>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="rounded-full border border-neutral-200 bg-surface-muted px-5 py-3 text-sm font-medium text-neutral-700 outline-none transition hover:border-brand-600/50 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
          >
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        {/* Tickets table */}
        <div className="overflow-hidden rounded-3xl bg-white">
          {loadingTickets ? (
            <div className="flex items-center justify-center gap-3 p-12 text-neutral-500">
              <RefreshCw
                size={18}
                className="animate-spin text-brand-600"
              />
              Loading unassigned tickets...
            </div>
          ) : isError && tickets.length === 0 ? (
            <div className="p-12 text-center">
              <AlertCircle
                className="mx-auto mb-3 text-red-400"
                size={40}
              />

              <h3 className="font-semibold text-neutral-800">
                Unable to load tickets
              </h3>

              <button
                type="button"
                onClick={() => refetchTickets()}
                className="mt-4 rounded-full bg-gradient-to-r from-brand-600 to-brand-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
              >
                Try Again
              </button>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-brand-600/10 text-brand-600">
                <Ticket size={28} />
              </div>

              <h3 className="font-semibold text-neutral-800">
                No unassigned tickets found
              </h3>

              <p className="mt-1 text-sm text-neutral-500">
                All matching tickets may already be assigned.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto p-3 sm:p-4">
              <table className="w-full min-w-[700px] text-left">
                <thead className="bg-surface-muted text-xs text-neutral-500">
                  <tr>
                    <th className="rounded-l-2xl px-4 py-3.5 font-medium xl:px-5">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={handleSelectAll}
                        title="Select all filtered tickets"
                        className="h-4 w-4 cursor-pointer accent-brand-600"
                      />
                    </th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">Ticket</th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">Requester</th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">Priority</th>
                    <th className="hidden px-4 py-3.5 font-medium xl:table-cell xl:px-5">Created</th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">
                      Assign Agent
                    </th>
                    <th className="rounded-r-2xl px-4 py-3.5 font-medium xl:px-5">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-100">
                  {filteredTickets.map((ticket) => {
                    const ticketId = ticket._id;

                    const ticketNumber =
                      ticket.ticketNumber ||
                      ticket.TicketNumber ||
                      ticketId;

                    const subject =
                      ticket.subject ||
                      ticket.Subject ||
                      "Untitled ticket";

                    const requesterEmail =
                      ticket.requesterEmail ||
                      ticket.RequesterEmail ||
                      ticket.requesterId?.email ||
                      ticket.RequesterId?.Email ||
                      "N/A";

                    const ticketPriority = String(
                      ticket.priority ||
                        ticket.Priority ||
                        "medium"
                    ).toLowerCase();

                    const createdAt =
                      ticket.createdAt || ticket.CreatedAt;

                    return (
                      <tr
                        key={ticketId}
                        className={`transition hover:bg-surface-muted ${
                          selectedTickets.includes(ticketId) ? "bg-brand-600/5" : ""
                        }`}
                      >
                        <td className="px-5 py-4">
                          <input
                            type="checkbox"
                            checked={selectedTickets.includes(ticketId)}
                            onChange={() => handleSelectTicket(ticketId)}
                            className="h-4 w-4 cursor-pointer accent-brand-600"
                          />
                        </td>
                        {/* Ticket details */}
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/admin/tickets/${ticketId}`
                              )
                            }
                            className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50"
                          >
                            <span className="rounded-full bg-brand-600/10 px-2.5 py-1 text-xs font-bold text-brand-600 hover:bg-brand-600/20">
                              {ticketNumber}
                            </span>

                           
                          </button>
                        </td>

                        {/* Requester */}
                        <td className="px-5 py-4 text-sm text-neutral-600">
                          {requesterEmail}
                        </td>

                        {/* Priority */}
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              priorityStyle[ticketPriority] ||
                              "bg-neutral-100 text-neutral-600"
                            }`}
                          >
                            {ticketPriority}
                          </span>
                        </td>

                        {/* Created date */}
                        <td className="hidden px-4 py-3.5 text-sm text-neutral-500 xl:table-cell xl:px-5">
                          {createdAt
                            ? new Date(
                                createdAt
                              ).toLocaleDateString()
                            : "N/A"}
                        </td>

                        {/* Agent dropdown */}
                        <td className="px-4 py-3.5 xl:px-5">
                          <select
                            value={
                              selectedAgents[ticketId] || ""
                            }
                            onChange={(e) =>
                              handleAgentChange(
                                ticketId,
                                e.target.value
                              )
                            }
                            disabled={
                              loadingAgents ||
                              agents.length === 0 ||
                              assigningId === ticketId
                            }
                            className="w-44 rounded-full border border-neutral-200 bg-surface-muted px-3.5 py-2 text-sm text-neutral-700 outline-none transition hover:border-brand-600/50 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:opacity-60 xl:w-56 xl:px-4 xl:py-2.5"
                          >
                            <option value="">
                              {loadingAgents
                                ? "Loading agents..."
                                : agents.length === 0
                                  ? "No agents available"
                                  : "Select agent"}
                            </option>

                            {agents.map((agent) => {
                              const agentId = agent._id;

                              const agentName =
                                agent.name ||
                                agent.Name ||
                                agent.fullName ||
                                agent.FullName ||
                                agent.email ||
                                agent.Email ||
                                "Unnamed agent";

                              const agentEmail =
                                agent.email ||
                                agent.Email ||
                                "No email";

                              const avState = agent.availability?.state
                                ? ` [${agent.availability.state.replace(/_/g, " ")}]`
                                : "";

                              return (
                                <option
                                  key={agentId}
                                  value={agentId}
                                  disabled={agent.availability?.eligibleForTickets === false}
                                >
                                  {agentName} ({agentEmail}){avState}
                                </option>
                              );
                            })}
                          </select>
                        </td>

                        {/* Assign button */}
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            disabled={
                              assigningId === ticketId ||
                              loadingAgents ||
                              agents.length === 0 ||
                              !selectedAgents[ticketId]
                            }
                            onClick={() =>
                              assignTickets(ticketId)
                            }
                            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-brand-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-900/15 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 disabled:cursor-not-allowed disabled:bg-none disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
                          >
                            {assigningId === ticketId && (
                              <RefreshCw
                                size={14}
                                className="animate-spin"
                              />
                            )}
                            {assigningId === ticketId
                              ? "Assigning..."
                              : "Assign"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="px-1 text-sm text-neutral-500">
          Showing{" "}
          <strong className="text-brand-900">
            {filteredTickets.length}
          </strong>{" "}
          of{" "}
          <strong className="text-brand-900">{tickets.length}</strong>{" "}
          tickets
        </p>
      </div>
    </div>
  );
}