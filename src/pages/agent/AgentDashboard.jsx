import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Ticket,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Search,
  RefreshCw,
  ArrowUpRight,
  CalendarDays,
  RotateCcw,
  Inbox,
  TrendingUp,
  Headset,
  X,
  ChevronDown,
  Mail,
} from "lucide-react";

import { useGetMyAssignedTicketsQuery } from "../../services/RTK/agentApi";
import AgentAccessRequestsPanel from "../../components/impersonation/AgentAccessRequestsPanel";
import AgentAttendancePanel from "../../components/attendance/AgentAttendancePanel";
import AgentTransferBucketsSection from "../../components/tickets/AgentTransferBucketsSection";
import { useTheme } from "../../theme/ThemeProvider";
import { GRID_COL_CLASSES } from "../../design/templateRegistry";

/* ------------------------------------------------------------------ */
/* Helpers (logic unchanged)                                           */
/* ------------------------------------------------------------------ */
const normalize = (value) => {
  const s = String(value || "open")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  return s === "progress" ? "in progress" : s;
};

const getStatus = (ticket) => normalize(ticket.status || ticket.Status);

const getPriority = (ticket) =>
  normalize(ticket.priority || ticket.Priority || "medium");

const getTicketNumber = (ticket) =>
  ticket.ticketNumber ||
  ticket.TicketNumber ||
  `#${String(ticket._id || "").slice(-6).toUpperCase()}`;

const getCustomer = (ticket) =>
  ticket.requesterEmail ||
  ticket.RequesterEmail ||
  ticket.requesterId?.email ||
  ticket.requesterId?.Email ||
  ticket.RequesterId?.email ||
  ticket.RequesterId?.Email ||
  "Customer";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

/* ------------------------------------------------------------------ */
/* Style maps                                                          */
/* ------------------------------------------------------------------ */
// Card ke upar wala pastel area + status pill (screenshot ke Active/Sold jaisa)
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

const cap = (value) => value.replace(/\b\w/g, (l) => l.toUpperCase());

/* ------------------------------------------------------------------ */
/* Small components                                                    */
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

function TicketCard({ ticket, onOpen }) {
  const status = getStatus(ticket);
  const priority = getPriority(ticket);
  const customer = getCustomer(ticket);
  const theme = statusTheme[status] || statusTheme.closed;
  const subject = ticket.subject || ticket.Subject || "Untitled ticket";

  return (
    <li className="rounded-[28px] border border-white/80 bg-white/75 p-3 shadow-[0_6px_30px_rgba(120,110,160,0.07)] transition hover:shadow-[0_14px_40px_rgba(120,110,160,0.14)]">
      {/* Pastel top area */}
      <div className={`relative flex h-36 flex-col justify-between rounded-2xl p-3 ${theme.area}`}>
        <div className="flex items-start justify-between">
          <span className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${theme.pill}`}>
            {cap(status)}
          </span>

          <button
            type="button"
            aria-label={`Open ticket ${getTicketNumber(ticket)}`}
            onClick={onOpen}
            disabled={!ticket._id}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-neutral-700 transition hover:bg-white disabled:opacity-50"
          >
            <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="flex items-end justify-between">
          <p className="text-2xl font-medium tracking-tight">
            {getTicketNumber(ticket)}
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-neutral-500">
            <CalendarDays size={13} />
            {formatDate(ticket.createdAt || ticket.CreatedAt)}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="px-2 pb-1 pt-4">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-neutral-900">
          {subject}
        </h3>

        <div className="mt-3 flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-900 text-xs font-medium uppercase text-white">
            {customer.charAt(0)}
          </div>
          <span className="truncate text-xs text-neutral-500">{customer}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpen}
          disabled={!ticket._id}
          className={`${blackBtn} flex-1 !py-3`}
        >
          <Mail size={15} />
          View Details
        </button>

        <span
          className={`inline-flex items-center rounded-full px-4 py-3 text-xs font-medium ${
            priorityStyles[priority] || priorityStyles.low
          }`}
        >
          {cap(priority)}
        </span>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function AgentDashboard() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetMyAssignedTicketsQuery();

  const tickets = useMemo(() => {
    if (Array.isArray(data?.tickets)) return data.tickets;
    if (Array.isArray(data?.data?.tickets)) return data.data.tickets;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data)) return data;
    return [];
  }, [data]);

  const stats = useMemo(
    () => ({
      total: data?.stats?.total ?? 0,
      open: data?.stats?.open ?? 0,
      progress: data?.stats?.progress ?? 0,
      resolved: data?.stats?.resolved ?? 0,
      closed: data?.stats?.closed ?? 0,
      urgent: data?.stats?.urgent ?? 0,
    }),
    [data?.stats]
  );

  const filteredTickets = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const number = String(getTicketNumber(ticket)).toLowerCase();
      const subject = String(ticket.subject || ticket.Subject || "").toLowerCase();
      const customer = String(getCustomer(ticket)).toLowerCase();

      return (
        (number.includes(query) ||
          subject.includes(query) ||
          customer.includes(query)) &&
        (statusFilter === "all" || getStatus(ticket) === statusFilter) &&
        (priorityFilter === "all" || getPriority(ticket) === priorityFilter)
      );
    });
  }, [tickets, search, statusFilter, priorityFilter]);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");
  };

  const hasFilters =
    search !== "" || statusFilter !== "all" || priorityFilter !== "all";

  const openTicket = (ticket) => {
    if (ticket?._id) navigate(`/agent/tickets/${ticket._id}`);
  };

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const activeWorkload = stats.open + stats.progress;
  const barTotal = stats.open + stats.progress + stats.resolved + stats.closed;
  const { layoutConfig = {}, componentConfig = {} } = useTheme();
  const statGridCols = GRID_COL_CLASSES[layoutConfig.gridLayout] || "grid-cols-2 lg:grid-cols-4";

  const barParts = [
    { label: "Open", value: stats.open, color: "bg-sky-400" },
    { label: "In progress", value: stats.progress, color: "bg-orange-300" },
    { label: "Resolved", value: stats.resolved, color: "bg-emerald-400" },
    { label: "Closed", value: stats.closed, color: "bg-neutral-400" },
  ];

  const tabCount = (value) =>
    value === "all"
      ? tickets.length
      : tickets.filter((t) => getStatus(t) === value).length;

  return (
    <div className="space-y-6">
      {/* ---------- 1 & 2. Header, Welcome & Agent Workload Summary ---------- */}
      <section
        className="crm-card relative overflow-hidden rounded-[28px] border border-white/80 p-5 sm:p-6 lg:p-8"
        style={{
          backgroundImage:
            "linear-gradient(135deg, var(--brand-50) 0%, var(--surface) 55%, var(--brand-100) 100%)",
        }}
      >
        <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-center">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3.5 py-1.5 text-xs text-neutral-600">
              <Headset size={14} />
              Agent workspace ·{" "}
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>

            <h1 className="mt-5 text-3xl font-medium leading-[1.1] tracking-tight sm:text-4xl xl:text-5xl">
              {greeting},
              <br />
              Agent.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-7 text-neutral-500 sm:text-base">
              {isLoading
                ? "Loading your queue..."
                : activeWorkload > 0
                  ? `You have ${activeWorkload} active ${activeWorkload === 1 ? "ticket" : "tickets"} waiting on you${stats.urgent > 0 ? `, ${stats.urgent} marked urgent` : ""}.`
                  : "Your queue is clear. New assignments will show up here."}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate("/agent/my-tickets")}
                className={blackBtn}
              >
                Go to my tickets
                <ArrowUpRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className={whiteBtn}
              >
                <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>
          </div>

          {/* Workload */}
          {componentConfig.showCharts !== false && (
            <div className="crm-card rounded-3xl border border-white/80 bg-white/70 p-6 backdrop-blur">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm text-neutral-500">Your workload</p>
                <p className="mt-1 text-4xl font-medium tracking-tight">
                  {isLoading ? "—" : stats.total}
                  <span className="ml-2 text-sm font-normal text-neutral-400">
                    assigned
                  </span>
                </p>
              </div>

              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                Live
              </span>
            </div>

            <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-neutral-200/70">
              {!isLoading &&
                barTotal > 0 &&
                barParts.map((part) =>
                  part.value > 0 ? (
                    <div
                      key={part.label}
                      className={part.color}
                      style={{ width: `${(part.value / barTotal) * 100}%` }}
                      title={`${part.label}: ${part.value}`}
                    />
                  ) : null
                )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {barParts.map((part) => (
                <div key={part.label} className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${part.color}`} />
                  <span className="text-neutral-500">{part.label}</span>
                  <span className="ml-auto font-medium">
                    {isLoading ? "—" : part.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
          )}
        </div>
      </section>

      {/* ---------- Workload Stat Tiles ---------- */}
      {componentConfig.showStatCards !== false && (
        <section className={`grid gap-3 ${statGridCols}`}>
          <StatTile
            title="Assigned to you"
            value={stats.total}
            icon={Ticket}
            description="All tickets in your queue"
            loading={isLoading}
          />
          <StatTile
            title="Waiting on you"
            value={stats.open}
            icon={Clock3}
            description="Open and untouched"
            loading={isLoading}
          />
          <StatTile
            title="Being handled"
            value={stats.progress}
            icon={TrendingUp}
            description="Currently in progress"
            loading={isLoading}
          />
          <StatTile
            title="Wrapped up"
            value={stats.resolved}
            icon={CheckCircle2}
            description="Resolved so far"
            loading={isLoading}
          />
        </section>
      )}

      {/* ---------- 3. Shift Attendance & Availability ---------- */}
      <AgentAttendancePanel />

      {/* ---------- 4. Important Alerts / Pending Actions ---------- */}
      <AgentAccessRequestsPanel />

      {isError && (
        <section
          role="alert"
          className="flex items-start gap-3 rounded-3xl border border-red-200 bg-red-50/80 p-4"
        >
          <div className="rounded-full bg-red-100 p-2 text-red-600">
            <AlertCircle size={20} />
          </div>
          <div className="flex-1">
            <h3 className="font-medium text-red-800">
              We couldn't load your tickets
            </h3>
            <p className="mt-1 text-sm text-red-700">
              {error?.data?.message ||
                error?.error ||
                "Please check your login or backend API."}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-2 text-sm font-semibold text-red-800 underline underline-offset-4"
            >
              Retry
            </button>
          </div>
        </section>
      )}

      {!isLoading && !isError && stats.urgent > 0 && (
        <section className="flex flex-col gap-4 rounded-3xl border border-red-100 bg-[#fdeceb] p-5 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/80 text-red-600">
            <AlertCircle size={22} />
          </div>

          <div className="flex-1">
            <h3 className="font-medium">Needs your attention</h3>
            <p className="mt-1 text-sm text-neutral-600">
              {stats.urgent} urgent{" "}
              {stats.urgent === 1 ? "ticket is" : "tickets are"} waiting for a
              reply.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPriorityFilter("urgent")}
            className={blackBtn}
          >
            Show urgent
            <ArrowUpRight size={16} />
          </button>
        </section>
      )}

      {/* ---------- 5. My Ticket Queue ---------- */}
      {componentConfig.showTables !== false && (
        <section className="crm-card rounded-[28px] border border-white/80 bg-gradient-to-b from-white/80 to-white/40 p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-medium tracking-tight">Your queue</h2>
            <span className="rounded-full bg-brand-900 px-3 py-1 text-xs font-medium text-white">
              {filteredTickets.length}
            </span>
          </div>
          <p className="text-sm text-neutral-500">
            Search, filter and open the tickets assigned to you.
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

          <div className="relative">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
              className="w-full appearance-none rounded-full border border-white/80 bg-white/80 py-3 pl-4 pr-10 text-sm font-medium text-neutral-700 outline-none transition focus:border-black/30 focus:ring-4 focus:ring-black/5"
            >
              <option value="all">All priorities</option>
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
              <option value="urgent">Urgent priority</option>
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
          aria-label="Filter by status"
          className="mt-4 flex gap-2 overflow-x-auto pb-1"
        >
          {statusTabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-brand-900 text-white"
                    : "border border-white/80 bg-white/70 text-neutral-600 hover:bg-white"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    active ? "bg-white/20 text-white" : "bg-neutral-100 text-neutral-500"
                  }`}
                >
                  {tabCount(tab.value)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-neutral-500">Active filters</span>

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-neutral-700"
              >
                Search: {search}
                <X size={12} />
              </button>
            )}
            {statusFilter !== "all" && (
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium capitalize text-neutral-700"
              >
                {statusFilter}
                <X size={12} />
              </button>
            )}
            {priorityFilter !== "all" && (
              <button
                type="button"
                onClick={() => setPriorityFilter("all")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium capitalize text-neutral-700"
              >
                {priorityFilter} priority
                <X size={12} />
              </button>
            )}
          </div>
        )}

        {/* List / states */}
        <div className="mt-5">
          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-[28px] bg-white/60"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-3xl border border-red-200 bg-white/70 px-5 py-14 text-center">
              <AlertCircle size={30} className="mx-auto text-red-400" />
              <h3 className="mt-3 font-medium">We couldn't display your tickets</h3>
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
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#fdebe0] text-neutral-700">
                <Inbox size={26} />
              </div>
              <h3 className="mt-4 font-medium">Nothing to show</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500">
                {tickets.length === 0
                  ? "No tickets are assigned to you yet. New assignments will appear here."
                  : "No tickets match your search or filters."}
              </p>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className={`${whiteBtn} mt-4`}>
                  <RotateCcw size={15} />
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTickets.map((ticket) => (
                <TicketCard
                  key={ticket._id || getTicketNumber(ticket)}
                  ticket={ticket}
                  onOpen={() => openTicket(ticket)}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2 px-1 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Showing <strong className="text-neutral-900">{filteredTickets.length}</strong>{" "}
            of <strong className="text-neutral-900">{tickets.length}</strong> tickets
          </span>

          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-2">
              <RefreshCw size={13} className="animate-spin" />
              Updating...
            </span>
          )}
        </div>
      </section>
      )}

      {/* ---------- 6. Transfer & Escalation Tracking ---------- */}
      <AgentTransferBucketsSection />
    </div>
  );
}