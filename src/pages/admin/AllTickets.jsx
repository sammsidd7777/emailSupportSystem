
import { Link } from "react-router-dom";
import { useState } from "react";
import {
  Search,
  RefreshCw,
  Ticket,
  Clock,
  CheckCircle,
  AlertCircle,
  Download,
  ArrowUpRight,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  useAllTicketsQuery,
} from "../../services/RTK/ticketApi";
import {
  useAssignTicketMutation,
  useGetAgentListQuery,
} from "../../services/RTK/adminApi";

export default function AllTickets({ agents: propAgents = [] }) {
  // Existing filters
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [reassigningId, setReassigningId] = useState(null);

  // Tickets API
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAllTicketsQuery();

  const { data: agentListData } = useGetAgentListQuery();
  const [assignTicket] = useAssignTicketMutation();

  const agents =
    Array.isArray(propAgents) && propAgents.length > 0
      ? propAgents
      : Array.isArray(agentListData?.agents)
        ? agentListData.agents
        : [];

  // Backend returns: { totalTicket, assignTicket, unAssinTicket }
  const tickets = Array.isArray(data?.totalTicket)
    ? data.totalTicket
    : [];

  // Ticket helpers
  const getStatus = (ticket) => {
    const raw = String(ticket.Status || ticket.status || "open")
      .toLowerCase()
      .replace(/[_-]+/g, "-")
      .replace(/\s+/g, "-")
      .trim();
    return raw === "progress" ? "in-progress" : raw;
  };

  const getPriority = (ticket) =>
    String(ticket.Priority || ticket.priority || "medium").toLowerCase();

  const getRequester = (ticket) => {
    const requester =
      ticket.RequesterId || ticket.requesterId;

    return requester && typeof requester === "object"
      ? requester
      : null;
  };

  const getAgent = (ticket) => {
    const agent =
      ticket.AssignedTo || ticket.assignedTo;

    return agent && typeof agent === "object"
      ? agent
      : null;
  };

  // Search and filters
  const filteredTickets = tickets.filter((ticket) => {
    const query = search.toLowerCase();

    const requesterEmail =
      ticket.RequesterEmail ||
      ticket.requesterEmail ||
      ticket.RequesterId?.Email ||
      ticket.requesterId?.email ||
      "";

    const ticketNumber = String(
      ticket.TicketNumber || ticket.ticketNumber || ""
    );

    const subject = String(
      ticket.Subject || ticket.subject || ""
    );

    const ticketStatus = getStatus(ticket);
    const ticketPriority = getPriority(ticket);

    const matchesSearch =
      ticketNumber.toLowerCase().includes(query) ||
      subject.toLowerCase().includes(query) ||
      requesterEmail.toLowerCase().includes(query);

    const matchesStatus =
      status === "all" || ticketStatus === status;

    const matchesPriority =
      priority === "all" || ticketPriority === priority;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Statistics
  const openCount = tickets.filter(
    (ticket) => getStatus(ticket) === "open"
  ).length;

  const inProgressCount = tickets.filter(
    (ticket) => getStatus(ticket) === "in-progress"
  ).length;

  const resolvedCount = tickets.filter(
    (ticket) => getStatus(ticket) === "resolved"
  ).length;

  const closedCount = tickets.filter(
    (ticket) => getStatus(ticket) === "closed"
  ).length;

  const handleReassign = async (ticketId, agentId) => {
    if (!ticketId || !agentId) return;
    try {
      setReassigningId(ticketId);
      const res = await assignTicket({ ticketId, agentId }).unwrap();
      toast.success(res?.message || "Ticket assigned successfully.");
    } catch (err) {
      toast.error(
        err?.data?.message || err?.message || "Failed to assign ticket."
      );
    } finally {
      setReassigningId(null);
    }
  };

  const exportTicketsCsv = () => {
    const rows = [
      ["Ticket Number", "Subject", "Requester Email", "Status", "Priority", "Created At"],
      ...filteredTickets.map((t) => [
        t.TicketNumber || t.ticketNumber || t._id,
        t.Subject || t.subject || "",
        t.RequesterEmail || t.requesterEmail || t.RequesterId?.Email || "",
        getStatus(t),
        getPriority(t),
        t.CreatedAt || t.createdAt ? new Date(t.CreatedAt || t.createdAt).toISOString() : "",
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crm-tickets-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Badge styles
  const priorityClasses = {
    low: "bg-neutral-100 text-neutral-600",
    medium: "bg-sky-50 text-sky-700",
    high: "bg-orange-50 text-orange-700",
    urgent: "bg-red-50 text-red-700",
  };

  const statusClasses = {
    open: "bg-sky-50 text-sky-700 ring-sky-200",
    "in-progress": "bg-amber-50 text-amber-700 ring-amber-200",
    resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    closed: "bg-neutral-100 text-neutral-500 ring-neutral-200",
  };

  return (
    <div className="min-h-full">
      <div className="space-y-5">

        {/* Page Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-brand-900 sm:text-4xl xl:text-5xl">
              All Tickets
            </h1>

            <p className="mt-2 text-sm text-neutral-500 sm:text-base">
              Monitor and manage all customer support tickets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={exportTicketsCsv}
              disabled={filteredTickets.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-3.5 text-sm font-semibold text-brand-900 transition hover:bg-surface-muted disabled:opacity-50"
            >
              <Download size={16} />
              Export CSV
            </button>

            <button
              onClick={refetch}
              disabled={isFetching}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-brand-900 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-brand-900/20 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={isFetching ? "animate-spin" : ""}
              />

              {isFetching ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            featured
            title="Total Tickets"
            value={data?.totalCount ?? tickets.length}
            icon={<Ticket size={20} />}
          />

          <StatCard
            title="Open Tickets"
            value={openCount}
            icon={<AlertCircle size={20} />}
          />

          <StatCard
            title="In Progress"
            value={inProgressCount}
            icon={<Clock size={20} />}
          />

          <StatCard
            title="Resolved"
            value={resolvedCount}
            icon={<CheckCircle size={20} />}
          />

        </div>

        {/* ERROR */}
        {isError && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error?.data?.message ||
              error?.error ||
              "Failed to load tickets. Please try again."}

            <button
              onClick={refetch}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* SEARCH AND FILTERS */}
        <div className="grid grid-cols-1 gap-3 rounded-3xl bg-white p-4 sm:p-5 md:grid-cols-3">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket, subject, email..."
              className="w-full rounded-full border border-neutral-200 bg-surface-muted py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-neutral-400 hover:border-brand-600/50 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-full border border-neutral-200 bg-surface-muted px-5 py-3 text-sm font-medium text-neutral-700 outline-none transition hover:border-brand-600/50 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/15"
          >
            <option value="all">All Statuses ({tickets.length})</option>
            <option value="open">Open ({openCount})</option>
            <option value="in-progress">In Progress ({inProgressCount})</option>
            <option value="resolved">Resolved ({resolvedCount})</option>
            <option value="closed">Closed ({closedCount})</option>
          </select>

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

        {/* TICKETS TABLE */}
        <div className="overflow-hidden rounded-3xl bg-white">

          {isLoading ? (
            <div className="flex items-center justify-center gap-3 p-12 text-neutral-500">
              <RefreshCw
                size={18}
                className="animate-spin text-brand-600"
              />
              Loading tickets...
            </div>

          ) : filteredTickets.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-brand-600/10 text-brand-600">
                <Ticket size={28} />
              </div>

              <h3 className="font-semibold text-neutral-800">
                No tickets found
              </h3>

              <p className="mt-1 text-sm text-neutral-500">
                Try changing your search or filters.
              </p>
            </div>

          ) : (
            <div className="overflow-x-auto p-3 sm:p-4">

              <table className="w-full min-w-[700px] text-left">

                <thead className="bg-surface-muted text-xs text-neutral-500">
                  <tr>

                    <th className="rounded-l-2xl px-4 py-3.5 font-medium xl:px-5">
                      Ticket
                    </th>

                    <th className="px-4 py-3.5 font-medium xl:px-5">
                      Requester
                    </th>

                    <th className="px-4 py-3.5 font-medium xl:px-5">
                      Assigned Agent
                    </th>

                    <th className="px-4 py-3.5 font-medium xl:px-5">
                      Priority
                    </th>

                    <th className="rounded-r-2xl px-4 py-3.5 font-medium xl:rounded-r-none xl:px-5">
                      Status
                    </th>

                    <th className="hidden rounded-r-2xl px-4 py-3.5 font-medium xl:table-cell xl:px-5">
                      Created
                    </th>

                

                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-100">

                  {filteredTickets.map((ticket) => {
                    const requester = getRequester(ticket);
                    const agent = getAgent(ticket);

                    const ticketStatus = getStatus(ticket);
                    const ticketPriority = getPriority(ticket);

                    const ticketNumber =
                      ticket.TicketNumber ||
                      ticket.ticketNumber ||
                      ticket._id;

                    const requesterEmail =
                      ticket.RequesterEmail ||
                      ticket.requesterEmail ||
                      requester?.Email ||
                      requester?.email ||
                      "—";

                    const requesterName =
                      requester?.Name ||
                      requester?.name ||
                      "Customer";

                    const assignedAgentId =
                      agent?._id ||
                      (typeof ticket.AssignedTo === "string"
                        ? ticket.AssignedTo
                        : "");

                    const matchedAgent =
                      agent?.Name || agent?.Email
                        ? agent
                        : agents.find(
                            (a) => String(a._id) === String(assignedAgentId)
                          );

                    const agentName =
                      matchedAgent?.Name ||
                      matchedAgent?.name ||
                      matchedAgent?.Email ||
                      (assignedAgentId ? "Assigned Agent" : "Unassigned");

                    const isTerminalStatus = ["resolved", "closed"].includes(
                      ticketStatus
                    );

                    const createdAt =
                      ticket.CreatedAt || ticket.createdAt;


                    return (
                      <tr
                        key={ticket._id}
                        className="transition hover:bg-surface-muted"
                      >

                        {/* TICKET */}
                        <td className="px-5 py-4 max-w-[260px]">
                          <div className="flex flex-col gap-1">
                            <Link
                              to={`/admin/tickets/${ticket._id}`}
                              className="inline-flex w-fit items-center gap-1 rounded-full bg-brand-600/10 px-2.5 py-1 text-xs font-bold text-brand-600 hover:bg-brand-600 hover:text-white transition"
                            >
                              {ticketNumber}
                              <ArrowUpRight size={12} />
                            </Link>
                            <p className="truncate text-xs font-medium text-neutral-700">
                              {ticket.Subject || ticket.subject || "Untitled ticket"}
                            </p>
                          </div>
                        </td>

                        {/* REQUESTER */}
                        <td className="px-5 py-4 text-sm text-neutral-600">
                          <p className="font-medium text-neutral-800">
                            {requesterName}
                          </p>

                          <p className="text-neutral-500">
                            {requesterEmail}
                          </p>
                        </td>

                        {/* ASSIGNED AGENT */}
                        <td className="px-4 py-3.5 text-sm text-neutral-600 xl:px-5">
                          {isTerminalStatus || agents.length === 0 ? (
                            <span className="font-medium text-neutral-700">
                              {agentName}
                            </span>
                          ) : (
                            <select
                              aria-label={`Assign agent for ${ticketNumber}`}
                              value={assignedAgentId ? String(assignedAgentId) : ""}
                              disabled={reassigningId === ticket._id}
                              onChange={(e) =>
                                handleReassign(ticket._id, e.target.value)
                              }
                              className="max-w-[180px] rounded-full border border-neutral-200 bg-surface-muted px-3 py-1.5 text-xs font-medium text-neutral-700 outline-none transition hover:border-brand-600/50 focus:border-brand-600 disabled:opacity-50"
                            >
                              <option value="" disabled>
                                Unassigned
                              </option>
                              {agents
                                .filter((a) => a.Status !== false)
                                .map((a) => {
                                  const stateLabel = a.availability?.state
                                    ? ` (${a.availability.state.replace(/_/g, " ")})`
                                    : "";
                                  return (
                                    <option
                                      key={a._id}
                                      value={String(a._id)}
                                      disabled={a.availability?.eligibleForTickets === false}
                                    >
                                      {a.Name || a.Email}
                                      {stateLabel}
                                    </option>
                                  );
                                })}
                            </select>
                          )}
                        </td>

                        {/* PRIORITY */}
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              priorityClasses[ticketPriority] ||
                              "bg-neutral-100 text-neutral-600"
                            }`}
                          >
                            {ticketPriority}
                          </span>
                        </td>

                        {/* STATUS */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                              statusClasses[ticketStatus] ||
                              "bg-neutral-100 text-neutral-500 ring-neutral-200"
                            }`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />

                            {ticketStatus.replace("-", " ")}
                          </span>
                        </td>

                        {/* CREATED */}
                        <td className="hidden px-4 py-3.5 text-sm text-neutral-500 xl:table-cell xl:px-5">
                          {createdAt
                            ? new Date(createdAt).toLocaleDateString()
                            : "—"}
                        </td>

                        

                      </tr>
                    );
                  })}

                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <p className="px-1 text-sm text-neutral-500">
          Showing{" "}
          <strong className="text-brand-900">
            {filteredTickets.length}
          </strong>{" "}
          of{" "}
          <strong className="text-brand-900">
            {tickets.length}
          </strong>{" "}
          tickets
        </p>

      </div>
    </div>
  );
}

// STATISTICS CARD
function StatCard({ title, value, icon, featured = false }) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl p-5 sm:p-6 ${
        featured
          ? "bg-gradient-to-br from-brand-600 via-brand-800 to-brand-950 text-white"
          : "bg-white text-brand-900"
      }`}
    >
      {featured && (
        <div className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rounded-full border border-white/10" />
      )}

      <div className="flex items-start justify-between gap-3">
        <span className="text-base font-medium">
          {title}
        </span>

        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            featured
              ? "bg-white text-brand-900"
              : "bg-brand-600/10 text-brand-600"
          }`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-4 text-5xl font-semibold tracking-tight">
        {value}
      </p>
    </div>
  );
}
