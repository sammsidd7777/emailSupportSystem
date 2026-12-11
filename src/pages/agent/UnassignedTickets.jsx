import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Inbox,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  Clock3,
  Flame,
  UserRound,
  HandHelping,
  RotateCcw,
  X,
} from "lucide-react";

import {
  useGetUnassignedTicketsQuery,
  useAssignTicketToMeMutation,
} from "../../services/RTK/agentApi";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const normalize = (value) =>
  String(value || "low")
    .trim()
    .toLowerCase()
    .replace(/[_-]/g, " ");

const cap = (value) => value.replace(/\b\w/g, (l) => l.toUpperCase());

const getPriority = (t) => normalize(t.Priority || t.priority);

const getTicketNumber = (t) =>
  t.TicketNumber ||
  t.ticketNumber ||
  `#${String(t._id || "").slice(-6).toUpperCase()}`;

const getSubject = (t) => t.Subject || t.subject || "Untitled ticket";
const getDescription = (t) => t.Description || t.description || "";

const getCustomer = (t) =>
  t.RequesterEmail ||
  t.requesterEmail ||
  t.RequesterId?.Email ||
  t.RequesterId?.Name ||
  t.requesterId?.email ||
  "Customer";

const getCreatedAt = (t) => t.createdAt || t.CreatedAt;

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Date unavailable";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const waitingLabel = (value) => {
  if (!value) return "—";
  const ms = Date.now() - new Date(value).getTime();
  if (Number.isNaN(ms) || ms < 0) return "—";
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
};

const priorityRank = { urgent: 0, high: 1, medium: 2, low: 3 };

const priorityTheme = {
  urgent: { area: "bg-[#fdeceb]", pill: "bg-red-200 text-red-900" },
  high: { area: "bg-[#fdebe0]", pill: "bg-orange-200 text-orange-900" },
  medium: { area: "bg-[#e4edfc]", pill: "bg-sky-200 text-sky-900" },
  low: { area: "bg-neutral-100", pill: "bg-neutral-200 text-neutral-700" },
};

const priorityTabs = [
  { value: "all", label: "All" },
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const glass = "border border-white/80 bg-white/70 backdrop-blur";
const blackBtn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40";
const whiteBtn =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/80 bg-white/80 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-white disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40";

/* ------------------------------------------------------------------ */
/* Components                                                          */
/* ------------------------------------------------------------------ */
function StatTile({ title, value, icon: Icon, description, loading }) {
  return (
    <article className={`rounded-3xl ${glass} p-5`}>
      <Icon size={17} className="text-neutral-500" strokeWidth={1.8} />
      <p className="mt-3 text-xs text-neutral-400">{title}</p>
      <p className="mt-0.5 text-[28px] font-medium leading-tight tracking-tight">
        {loading ? "—" : value}
      </p>
      <p className="mt-1 text-xs text-neutral-400">{description}</p>
    </article>
  );
}

function UnassignedCard({ ticket, claiming, disabled, onClaim }) {
  const priority = getPriority(ticket);
  const theme = priorityTheme[priority] || priorityTheme.low;
  const description = getDescription(ticket);
  const customer = getCustomer(ticket);

  return (
    <li className="flex flex-col rounded-[28px] border border-white/80 bg-white/75 p-3 shadow-[0_6px_30px_rgba(120,110,160,0.07)] transition hover:shadow-[0_14px_40px_rgba(120,110,160,0.14)]">
      {/* Pastel top area */}
      <div className={`flex h-32 flex-col justify-between rounded-2xl p-3 ${theme.area}`}>
        <div className="flex items-start justify-between">
          <span className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${theme.pill}`}>
            {cap(priority)} priority
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-neutral-600">
            <Clock3 size={12} />
            Waiting {waitingLabel(getCreatedAt(ticket))}
          </span>
        </div>

        <p className="break-all text-xl font-medium tracking-tight">
          {getTicketNumber(ticket)}
        </p>
      </div>

      {/* Body */}
      <div className="flex-1 px-2 pt-4">
        <h3 className="line-clamp-2 break-words text-lg font-medium leading-6">
          {getSubject(ticket)}
        </h3>

        <p className="mt-2 line-clamp-3 min-h-[72px] text-sm leading-6 text-neutral-500">
          {description || "No description provided."}
        </p>

        <div className="mt-3 flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-900 text-xs font-medium uppercase text-white">
            {customer.charAt(0)}
          </div>
          <span className="truncate text-xs text-neutral-500">{customer}</span>
        </div>

        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-neutral-400">
          <CalendarDays size={13} />
          {formatDate(getCreatedAt(ticket))}
        </p>
      </div>

      {/* Action */}
      <div className="mt-4">
        <button
          type="button"
          onClick={onClaim}
          disabled={disabled}
          className={`${blackBtn} w-full`}
        >
          {claiming ? (
            <RefreshCw size={15} className="animate-spin" />
          ) : (
            <HandHelping size={16} />
          )}
          {claiming ? "Assigning to you..." : "Get this ticket"}
        </button>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function UnassignedTicketsAgent() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [claimingId, setClaimingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetUnassignedTicketsQuery();

  const [assignTicketToMe] = useAssignTicketToMeMutation();

  const tickets = useMemo(() => {
    if (Array.isArray(data?.tickets)) return data.tickets;
    if (Array.isArray(data?.data?.tickets)) return data.data.tickets;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
  }, [data]);

  /* auto-dismiss feedback */
  useEffect(() => {
    if (!feedback.text) return;
    const t = setTimeout(() => setFeedback({ type: "", text: "" }), 6000);
    return () => clearTimeout(t);
  }, [feedback]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();

    return tickets
      .filter((t) => {
        const matchesSearch =
          getSubject(t).toLowerCase().includes(q) ||
          String(getTicketNumber(t)).toLowerCase().includes(q) ||
          getDescription(t).toLowerCase().includes(q) ||
          getCustomer(t).toLowerCase().includes(q);

        const matchesPriority =
          priorityFilter === "all" || getPriority(t) === priorityFilter;

        return matchesSearch && matchesPriority;
      })
      // Urgent first, then oldest first (jo sabse zyada wait kar raha hai)
      .sort((a, b) => {
        const rank =
          (priorityRank[getPriority(a)] ?? 9) -
          (priorityRank[getPriority(b)] ?? 9);
        if (rank !== 0) return rank;
        return new Date(getCreatedAt(a) || 0) - new Date(getCreatedAt(b) || 0);
      });
  }, [tickets, search, priorityFilter]);

  const countByPriority = (value) =>
    value === "all"
      ? tickets.length
      : tickets.filter((t) => getPriority(t) === value).length;

  const urgentCount = tickets.filter((t) =>
    ["urgent", "high"].includes(getPriority(t))
  ).length;

  const oldestWaiting = useMemo(() => {
    const dates = tickets
      .map((t) => new Date(getCreatedAt(t) || ""))
      .filter((d) => !Number.isNaN(d.getTime()));
    if (dates.length === 0) return "—";
    return waitingLabel(new Date(Math.min(...dates)));
  }, [tickets]);

  const hasFilters = search !== "" || priorityFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setPriorityFilter("all");
  };

  // Ticket apne naam assign karo, phir seedha ticket details pe le jao
  const handleClaim = async (ticket) => {
    if (!ticket?._id || claimingId) return;

    setClaimingId(ticket._id);
    setFeedback({ type: "", text: "" });

    try {
      await assignTicketToMe(ticket._id).unwrap();
      navigate(`/agent/tickets/${ticket._id}`);
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err?.data?.message ||
          err?.data?.error ||
          "Could not assign this ticket. It may already be taken by another agent.",
      });
      // List refresh karo taaki jo ticket kisi aur ne le liya wo hat jaye
      refetch();
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* ---------- Header ---------- */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex rounded-full bg-white/70 px-3.5 py-1.5 text-xs text-neutral-600">
            Agent workspace
          </p>
          <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
            Unassigned Tickets
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Pick up a ticket to assign it to yourself and start working on it.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className={blackBtn}
        >
          <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {/* ---------- Feedback ---------- */}
      {feedback.text && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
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
            aria-label="Dismiss message"
            className="rounded-full p-1 hover:bg-black/5"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ---------- Stat tiles ---------- */}
      <section className="grid gap-3 sm:grid-cols-3">
        <StatTile
          title="Waiting for an agent"
          value={tickets.length}
          icon={Inbox}
          description="Unassigned tickets"
          loading={isLoading}
        />
        <StatTile
          title="High and urgent"
          value={urgentCount}
          icon={Flame}
          description="Worth picking up first"
          loading={isLoading}
        />
        <StatTile
          title="Longest wait"
          value={oldestWaiting}
          icon={Clock3}
          description="Oldest unassigned ticket"
          loading={isLoading}
        />
      </section>

      {/* ---------- Queue panel ---------- */}
      <section className="rounded-[28px] border border-white/80 bg-gradient-to-b from-white/80 to-white/40 p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-medium tracking-tight">Open queue</h2>
            <span className="rounded-full bg-brand-900 px-3 py-1 text-xs font-medium text-white">
              {filteredTickets.length}
            </span>
          </div>
          <p className="text-sm text-neutral-500">
            Urgent tickets and the longest waits are shown first.
          </p>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ticket, subject or customer"
              aria-label="Search tickets"
              className="w-full rounded-full border border-white/80 bg-white/80 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-neutral-400 focus:border-black/30 focus:ring-4 focus:ring-black/5"
            />
          </div>

          {hasFilters && (
            <button type="button" onClick={clearFilters} className={whiteBtn}>
              <RotateCcw size={15} />
              Clear
            </button>
          )}
        </div>

        {/* Priority tabs */}
        <div
          role="tablist"
          aria-label="Filter by priority"
          className="mt-4 flex gap-2 overflow-x-auto pb-1"
        >
          {priorityTabs.map((tab) => {
            const active = priorityFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPriorityFilter(tab.value)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-brand-900 text-white"
                    : "border border-white/80 bg-white/70 text-neutral-600 hover:bg-white"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-neutral-100 text-neutral-500"
                  }`}
                >
                  {countByPriority(tab.value)}
                </span>
              </button>
            );
          })}
        </div>

        {/* States + grid */}
        <div className="mt-5">
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-96 animate-pulse rounded-[28px] bg-white/60"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-3xl border border-red-200 bg-white/70 px-5 py-14 text-center">
              <AlertCircle size={30} className="mx-auto text-red-400" />
              <h3 className="mt-3 font-medium">
                We couldn't load unassigned tickets
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-500">
                {error?.data?.message ||
                  error?.error ||
                  "Please check your login or backend API."}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className={`${blackBtn} mt-4`}
              >
                Retry
              </button>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-black/15 bg-white/50 px-5 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e3f5e7] text-neutral-700">
                <Inbox size={26} />
              </div>
              <h3 className="mt-4 font-medium">
                {tickets.length === 0 ? "Queue is clear" : "Nothing matches"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500">
                {tickets.length === 0
                  ? "There are no unassigned tickets right now. New tickets will show up here."
                  : "No unassigned tickets match your search or filters."}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className={`${whiteBtn} mt-4`}
                >
                  <RotateCcw size={15} />
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTickets.map((ticket) => (
                <UnassignedCard
                  key={ticket._id || getTicketNumber(ticket)}
                  ticket={ticket}
                  claiming={claimingId === ticket._id}
                  disabled={Boolean(claimingId) || !ticket._id}
                  onClaim={() => handleClaim(ticket)}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2 px-1 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing{" "}
            <strong className="text-neutral-900">{filteredTickets.length}</strong>{" "}
            of <strong className="text-neutral-900">{tickets.length}</strong>{" "}
            unassigned tickets
          </span>

          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-2">
              <RefreshCw size={13} className="animate-spin" />
              Updating...
            </span>
          )}
        </div>
      </section>
    </div>
  );
}