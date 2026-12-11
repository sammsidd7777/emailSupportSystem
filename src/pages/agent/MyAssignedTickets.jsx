import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Ticket,
  Clock3,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  CalendarDays,
  Mail,
  RotateCcw,
} from "lucide-react";
import { useGetMyAssignedTicketsQuery } from "../../services/RTK/agentApi";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
// "in_progress", "In Progress", "in-progress" -> "in progress"
const normalize = (value) => {
  const s = String(value || "open")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  return s === "progress" ? "in progress" : s;
};

const cap = (value) => value.replace(/\b\w/g, (l) => l.toUpperCase());

const statusTheme = {
  open: { area: "bg-[#e4edfc]", pill: "bg-sky-200 text-sky-900" },
  "in progress": { area: "bg-[#fdebe0]", pill: "bg-orange-200 text-orange-900" },
  resolved: { area: "bg-[#e3f5e7]", pill: "bg-emerald-200 text-emerald-900" },
  closed: { area: "bg-neutral-100", pill: "bg-neutral-200 text-neutral-700" },
};

const priorityStyles = {
  low: "bg-neutral-100 text-neutral-600",
  medium: "bg-sky-100 text-sky-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

const statusTabs = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "in progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const glass = "border border-white/80 bg-white/70 backdrop-blur";
const blackBtn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-brand-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40";
const whiteBtn =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white/80 bg-white/80 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-white disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40";

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function MyAssignedTickets() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const { data, isLoading, isError, refetch, isFetching } =
    useGetMyAssignedTicketsQuery();

  const tickets = Array.isArray(data?.tickets)
    ? data.tickets
    : Array.isArray(data?.data?.tickets)
      ? data.data.tickets
      : [];

  const getStatus = (t) => normalize(t.status || t.Status);
  const getPriority = (t) => normalize(t.priority || t.Priority || "low");

  const filteredTickets = useMemo(() => {
    const q = search.toLowerCase();

    return tickets.filter((ticket) => {
      const matchesSearch =
        (ticket.Subject || "").toLowerCase().includes(q) ||
        (ticket.TicketNumber || "").toLowerCase().includes(q) ||
        (ticket.Description || "").toLowerCase().includes(q);

      const matchesStatus =
        status === "all" ||
        normalize(ticket.status || ticket.Status) === status;

      return matchesSearch && matchesStatus;
    });
  }, [tickets, search, status]);

  const count = (value) =>
    value === "all"
      ? tickets.length
      : tickets.filter((t) => getStatus(t) === value).length;

  const hasFilters = search !== "" || status !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
  };

  const openTicket = (id) => navigate(`/agent/tickets/${id}`);

  return (
    <div className="space-y-6">
      {/* ---------- Header ---------- */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex rounded-full bg-white/70 px-3.5 py-1.5 text-xs text-neutral-600">
            Agent workspace
          </p>
          <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
            My Assigned Tickets
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            View and manage tickets assigned to your account.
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

      {/* ---------- Summary tiles ---------- */}
      <section className="grid gap-3 sm:grid-cols-3">
        <SummaryCard
          title="Assigned tickets"
          value={tickets.length}
          icon={<Ticket size={17} strokeWidth={1.8} />}
        />
        <SummaryCard
          title="In progress"
          value={count("in progress")}
          icon={<Clock3 size={17} strokeWidth={1.8} />}
        />
        <SummaryCard
          title="Resolved"
          value={count("resolved")}
          icon={<CheckCircle2 size={17} strokeWidth={1.8} />}
        />
      </section>

      {/* ---------- Ticket panel ---------- */}
      <section className="rounded-[28px] border border-white/80 bg-gradient-to-b from-white/80 to-white/40 p-4 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <h2 className="text-2xl font-medium tracking-tight">Ticket list</h2>
          <span className="rounded-full bg-brand-900 px-3 py-1 text-xs font-medium text-white">
            {filteredTickets.length}
          </span>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, ticket number..."
              aria-label="Search tickets"
              className="w-full rounded-full border border-white/80 bg-white/80 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-neutral-400 focus:border-black/30 focus:ring-4 focus:ring-black/5"
            />
          </div>

          <div className="relative">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by status"
              className="w-full appearance-none rounded-full border border-white/80 bg-white/80 py-3 pl-4 pr-10 text-sm font-medium text-neutral-700 outline-none transition focus:border-black/30 focus:ring-4 focus:ring-black/5"
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="in progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500"
            />
          </div>

          {hasFilters && (
            <button type="button" onClick={clearFilters} className={whiteBtn}>
              <RotateCcw size={15} />
              Clear
            </button>
          )}
        </div>

        {/* Status tabs */}
        <div
          role="tablist"
          aria-label="Status tabs"
          className="mt-4 flex gap-2 overflow-x-auto pb-1"
        >
          {statusTabs.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatus(tab.value)}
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
                  {count(tab.value)}
                </span>
              </button>
            );
          })}
        </div>

        {/* States + grid */}
        <div className="mt-5">
          {isLoading ? (
            <div className="flex items-center justify-center gap-3 rounded-3xl bg-white/50 p-12 text-neutral-500">
              <RefreshCw className="animate-spin" size={20} />
              Loading assigned tickets...
            </div>
          ) : isError ? (
            <div className="rounded-3xl border border-red-200 bg-white/70 p-12 text-center">
              <AlertCircle className="mx-auto text-red-400" size={32} />
              <p className="mt-3 font-medium">Could not load tickets</p>
              <button
                type="button"
                onClick={() => refetch()}
                className={`${blackBtn} mt-4`}
              >
                Try again
              </button>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-black/15 bg-white/50 p-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#fdebe0] text-neutral-700">
                <Ticket size={26} />
              </div>
              <p className="mt-4 font-medium">No tickets found</p>
              <p className="mt-1 text-sm text-neutral-500">
                Assigned tickets will appear here.
              </p>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTickets.map((ticket) => {
                const st = getStatus(ticket);
                const pr = getPriority(ticket);
                const theme = statusTheme[st] || statusTheme.closed;

                return (
                  <li
                    key={ticket._id}
                    className="flex flex-col rounded-[28px] border border-white/80 bg-white/75 p-3 shadow-[0_6px_30px_rgba(120,110,160,0.07)] transition hover:shadow-[0_14px_40px_rgba(120,110,160,0.14)]"
                  >
                    {/* Pastel top area */}
                    <div
                      className={`flex h-32 flex-col justify-between rounded-2xl p-3 ${theme.area}`}
                    >
                      <div className="flex items-start justify-between">
                        <span
                          className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${theme.pill}`}
                        >
                          {cap(st)}
                        </span>

                        <button
                          type="button"
                          aria-label="Open ticket"
                          onClick={() => openTicket(ticket._id)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-neutral-700 transition hover:bg-white"
                        >
                          <ArrowUpRight size={16} />
                        </button>
                      </div>

                      <p className="break-all text-xl font-medium tracking-tight">
                        {ticket.TicketNumber || ticket._id}
                      </p>
                    </div>

                    {/* Body */}
                    <div className="flex-1 px-2 pt-4">
                      <h3 className="line-clamp-2 break-words text-lg font-medium leading-6">
                        {ticket?.Subject || "Untitled ticket"}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-neutral-500">
                        {ticket.Description || "No description provided."}
                      </p>

                      <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-neutral-400">
                        <CalendarDays size={13} />
                        {ticket.createdAt
                          ? new Date(ticket.createdAt).toLocaleString()
                          : "Date unavailable"}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openTicket(ticket._id)}
                        className={`${blackBtn} flex-1`}
                      >
                        <Mail size={15} />
                        View Details
                      </button>

                      <span
                        className={`rounded-full px-4 py-3 text-xs font-medium ${
                          priorityStyles[pr] || priorityStyles.low
                        }`}
                      >
                        {cap(pr)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ title, value, icon }) {
  return (
    <div className={`rounded-3xl ${glass} p-5`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-600">
        {icon}
      </span>
      <p className="mt-3 text-xs text-neutral-400">{title}</p>
      <p className="mt-0.5 text-[28px] font-medium leading-tight tracking-tight">
        {value}
      </p>
    </div>
  );
}