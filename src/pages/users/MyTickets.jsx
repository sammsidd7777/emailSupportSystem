import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Ticket,
  Search,
  Plus,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Clock3,
  X,
  LayoutList,
  LayoutGrid,
  MoreVertical,
  Copy,
  ExternalLink,
  CalendarDays,
  UserRound,
} from "lucide-react";
import { useGetMyTicketsQuery } from "../../services/RTK/ticketApi";

const VIEW_STORAGE_KEY = "crm_my_tickets_view_mode";
const GRID_COLS_STORAGE_KEY = "crm_my_tickets_grid_cols";
const GRID_COLUMN_OPTIONS = [2, 3, 4, 5];

const GRID_COLUMN_CLASSES = {
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  5: "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
};

const readStoredViewMode = () => {
  try {
    const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
    return saved === "grid" || saved === "row" ? saved : "row";
  } catch {
    return "row";
  }
};

const readStoredGridCols = () => {
  try {
    const parsed = Number(window.localStorage.getItem(GRID_COLS_STORAGE_KEY));
    return GRID_COLUMN_OPTIONS.includes(parsed) ? parsed : 3;
  } catch {
    return 3;
  }
};

const statusTabs = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "pending", label: "Pending" },
  { value: "in progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

/* ---------- Design tokens (shared with AdminProfile / UserLayout / UserDashboard) ---------- */
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

const cardClass =
  "rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]";

const primaryButton = `inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-sm font-semibold text-white shadow-sm shadow-emerald-900/10 transition duration-200 hover:bg-emerald-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

const secondaryButton = `inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export default function MyTickets() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [viewMode, setViewMode] = useState(readStoredViewMode);
  const [cardsPerRow, setCardsPerRow] = useState(readStoredGridCols);

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, mode);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  const handleCardsPerRowChange = (cols) => {
    setCardsPerRow(cols);
    try {
      window.localStorage.setItem(GRID_COLS_STORAGE_KEY, String(cols));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetMyTicketsQuery();

  const tickets = Array.isArray(data)
    ? data
    : data?.tickets ??
      data?.data?.tickets ??
      (Array.isArray(data?.data) ? data.data : []);

  const normalizeStatus = (value = "") => {
    const normalized = String(value)
      .toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return normalized === "progress" ? "in progress" : normalized;
  };

  const getStatus = (ticket) =>
    normalizeStatus(ticket.status ?? ticket.Status ?? "open");

  const getPriority = (ticket) =>
    String(ticket.priority ?? ticket.Priority ?? "medium").toLowerCase();

  const getSubject = (ticket) =>
    ticket.subject ?? ticket.Subject ?? "Untitled ticket";

  const getId = (ticket) => ticket._id ?? ticket.id;

  const getTicketNumber = (ticket) =>
    ticket.ticketNumber ?? ticket.TicketNumber ?? getId(ticket) ?? "—";

  const getCategory = (ticket) => {
    const category = ticket.category ?? ticket.Category ?? "";
    return typeof category === "object"
      ? category?.name ?? category?.Name ?? "General"
      : category || "General";
  };

  const getAssignedAgent = (ticket) => {
    const assignee = ticket.AssignedTo ?? ticket.assignedTo;
    if (assignee && typeof assignee === "object") {
      return (
        assignee.Name ??
        assignee.name ??
        assignee.FullName ??
        assignee.fullName ??
        assignee.Email ??
        assignee.email ??
        "Assigned Agent"
      );
    }
    const named = ticket.assignedAgentName ?? ticket.AssignedAgentName;
    if (named) return named;
    if (assignee || ticket.Assigned || ticket.assigned) {
      return "Support Agent";
    }
    return "Unassigned";
  };

  const getCreatedDate = (ticket) => ticket.createdAt ?? ticket.CreatedAt;

  const getUpdatedDate = (ticket) =>
    ticket.updatedAt ??
    ticket.UpdatedAt ??
    ticket.LastMessageAt ??
    ticket.lastMessageAt ??
    getCreatedDate(ticket);

  const filteredTickets = tickets.filter((ticket) => {
    const searchableText = [
      getTicketNumber(ticket),
      getSubject(ticket),
      getCategory(ticket),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(search.trim().toLowerCase());
    const matchesStatus = status === "all" || getStatus(ticket) === status;

    return matchesSearch && matchesStatus;
  });

  const openTickets = tickets.filter((ticket) =>
    ["open", "pending", "in progress"].includes(getStatus(ticket))
  ).length;

  const resolvedTickets = tickets.filter((ticket) =>
    ["resolved", "closed"].includes(getStatus(ticket))
  ).length;

  /* display-only: count shown on each status tab */
  const countFor = (value) =>
    value === "all"
      ? tickets.length
      : tickets.filter((ticket) => getStatus(ticket) === value).length;

  const statusStyle = (value = "") => {
    const styles = {
      open: "bg-blue-50 text-blue-700 ring-blue-200",
      pending: "bg-amber-50 text-amber-700 ring-amber-200",
      "in progress": "bg-violet-50 text-violet-700 ring-violet-200",
      resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      closed: "bg-slate-100 text-slate-600 ring-slate-200",
    };
    return styles[normalizeStatus(value)] || "bg-slate-100 text-slate-600 ring-slate-200";
  };

  const statusRail = (value = "") => {
    const rails = {
      open: "bg-blue-400",
      pending: "bg-amber-400",
      "in progress": "bg-violet-400",
      resolved: "bg-emerald-500",
      closed: "bg-slate-300",
    };
    return rails[normalizeStatus(value)] || "bg-slate-300";
  };

  const priorityStyle = (value = "") => {
    const styles = {
      low: { text: "text-slate-600", dot: "bg-slate-400" },
      medium: { text: "text-amber-700", dot: "bg-amber-400" },
      high: { text: "text-orange-700", dot: "bg-orange-500" },
      urgent: { text: "text-red-700", dot: "bg-red-500" },
    };
    return (
      styles[String(value).toLowerCase()] || {
        text: "text-slate-600",
        dot: "bg-slate-400",
      }
    );
  };

  const formatDate = (date) => {
    if (!date) return "—";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const errorMessage =
    error?.data?.message ||
    error?.error ||
    error?.message ||
    "Unable to load tickets. Please try again.";

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">
      {/* ---------- Heading band ---------- */}
      <header
        className="relative overflow-hidden rounded-[28px] p-6 text-white shadow-[0_20px_50px_-20px_rgba(6,78,59,0.55)] sm:p-8"
        style={{
          backgroundColor: "var(--brand-900)",
          backgroundImage:
            "radial-gradient(circle at 15% 10%, color-mix(in srgb, var(--brand-400) 35%, transparent), transparent 45%), radial-gradient(circle at 90% 90%, color-mix(in srgb, var(--brand-500) 30%, transparent), transparent 42%), linear-gradient(135deg, var(--brand-900), var(--brand-700))",
        }}
      >
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              My tickets
            </h1>

            <p className="mt-2 max-w-md text-sm leading-6 text-emerald-50/75">
              Every request you've raised, in one place. Search, filter and
              jump back into any conversation.
            </p>

            {!isLoading && !isError && (
              <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
                <HeaderStat icon={<Ticket size={16} />} label="Total" value={tickets.length} />
                <HeaderStat icon={<Clock3 size={16} />} label="Active" value={openTickets} />
                <HeaderStat
                  icon={<CheckCircle2 size={16} />}
                  label="Resolved"
                  value={resolvedTickets}
                />
              </div>
            )}
          </div>

          <Link
            to="/user/create-ticket"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-white px-5 py-3 text-sm font-semibold text-emerald-900 shadow-lg shadow-emerald-950/20 transition duration-200 hover:bg-emerald-50 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:self-auto"
          >
            <Plus size={17} />
            New request
          </Link>
        </div>
      </header>

      {/* ---------- Loading ---------- */}
      {isLoading && (
        <div className={`flex min-h-56 flex-col items-center justify-center ${cardClass}`}>
          <LoaderCircle size={28} className="animate-spin text-emerald-700" />
          <p className="mt-3 text-sm text-slate-500">Loading your tickets...</p>
        </div>
      )}

      {/* ---------- Error ---------- */}
      {!isLoading && isError && (
        <div className={`border-red-200 p-8 text-center ${cardClass}`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle size={22} />
          </div>

          <h2 className="mt-4 font-semibold text-slate-900">
            We couldn't load your tickets
          </h2>

          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">{errorMessage}</p>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className={`${primaryButton} mt-5 px-5 py-2.5`}
          >
            <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
            Retry
          </button>
        </div>
      )}

      {/* ---------- Content ---------- */}
      {!isLoading && !isError && (
        <>
          {/* Search + filters */}
          <section className={`p-4 sm:p-5 ${cardClass}`}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by ID, subject or category"
                  aria-label="Search tickets"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm text-slate-800 outline-none transition duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 [&::-webkit-search-cancel-button]:hidden"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                {/* Row / Grid view toggle */}
                <div
                  role="group"
                  aria-label="Display view mode"
                  className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1"
                >
                  <button
                    type="button"
                    onClick={() => handleViewModeChange("row")}
                    aria-pressed={viewMode === "row"}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition duration-150 sm:text-sm ${focusRing} ${
                      viewMode === "row"
                        ? "bg-white text-emerald-800 shadow-sm ring-1 ring-slate-200/70"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <LayoutList size={15} />
                    <span>Row</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleViewModeChange("grid")}
                    aria-pressed={viewMode === "grid"}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition duration-150 sm:text-sm ${focusRing} ${
                      viewMode === "grid"
                        ? "bg-white text-emerald-800 shadow-sm ring-1 ring-slate-200/70"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <LayoutGrid size={15} />
                    <span>Grid</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className={secondaryButton}
                >
                  <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Status tabs */}
            <div
              role="tablist"
              aria-label="Filter by status"
              className="mt-4 flex gap-1 overflow-x-auto rounded-2xl bg-slate-100/80 p-1"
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
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition duration-200 ${focusRing} ${
                      active
                        ? "bg-white text-emerald-800 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200/70 text-slate-500"
                      }`}
                    >
                      {countFor(tab.value)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Ticket list / grid */}
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-3">
                <p className="text-sm text-slate-500">
                  <span className="font-semibold text-slate-900">
                    {filteredTickets.length}
                  </span>{" "}
                  {filteredTickets.length === 1 ? "ticket" : "tickets"} found
                </p>

                {isFetching && !isLoading && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <LoaderCircle size={14} className="animate-spin text-emerald-700" />
                    Updating
                  </span>
                )}
              </div>

              {viewMode === "grid" && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    Cards per row
                  </span>

                  <div
                    role="group"
                    aria-label="Cards per row"
                    className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-xs"
                  >
                    {GRID_COLUMN_OPTIONS.map((cols) => {
                      const active = cardsPerRow === cols;

                      return (
                        <button
                          key={cols}
                          type="button"
                          onClick={() => handleCardsPerRowChange(cols)}
                          aria-pressed={active}
                          title={`${cols} cards per row`}
                          className={`min-w-8 rounded-lg px-2.5 py-1 text-xs font-semibold transition duration-150 ${focusRing} ${
                            active
                              ? "bg-emerald-700 text-white shadow-xs"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          }`}
                        >
                          {cols}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {filteredTickets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-5 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                  <Ticket size={26} />
                </div>

                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {tickets.length === 0 ? "No tickets yet" : "Nothing matches your search"}
                </h3>

                <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
                  {tickets.length === 0
                    ? "Raise your first request and it will show up here."
                    : "Try a different keyword or switch to another status."}
                </p>

                {tickets.length === 0 && (
                  <Link to="/user/create-ticket" className={`${primaryButton} mt-5 px-5 py-3`}>
                    <Plus size={16} />
                    Raise a request
                  </Link>
                )}
              </div>
            ) : viewMode === "row" ? (
              <ul className="space-y-3">
                {filteredTickets.map((ticket) => {
                  const id = getId(ticket);
                  const ticketNumber = getTicketNumber(ticket);
                  const subject = getSubject(ticket);
                  const priority = getPriority(ticket);
                  const ticketStatus = getStatus(ticket);
                  const pStyle = priorityStyle(priority);
                  const assignedAgent = getAssignedAgent(ticket);
                  const createdDate = formatDate(getCreatedDate(ticket));
                  const updatedDate = formatDate(getUpdatedDate(ticket));

                  return (
                    <li
                      key={id ?? ticketNumber}
                      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white py-4 pl-6 pr-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-200 hover:border-emerald-200 hover:shadow-[0_12px_30px_-14px_rgba(6,78,59,0.25)] md:flex-row md:items-center md:pr-5"
                    >
                      <span
                        className={`absolute inset-y-0 left-0 w-1.5 ${statusRail(ticketStatus)}`}
                      />

                      {/* Main info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            {ticketNumber}
                          </span>

                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            {getCategory(ticket)}
                          </span>

                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <UserRound size={12} className="text-slate-400" />
                            {assignedAgent}
                          </span>
                        </div>

                        <p className="mt-2 truncate text-base font-semibold text-slate-900">
                          {subject}
                        </p>

                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span>Opened {createdDate}</span>
                          <span>•</span>
                          <span>Updated {updatedDate}</span>
                        </p>
                      </div>

                      {/* Meta + action */}
                      <div className="flex flex-wrap items-center gap-3 md:justify-end">
                        <span
                          className={`inline-flex items-center gap-2 text-sm font-medium capitalize ${pStyle.text}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${pStyle.dot}`} />
                          {priority}
                        </span>

                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${statusStyle(ticketStatus)}`}
                        >
                          {ticketStatus}
                        </span>

                        {id ? (
                          <Link
                            to={`/user/tickets/${id}`}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 hover:text-emerald-900 ${focusRing}`}
                          >
                            View
                            <ArrowRight
                              size={15}
                              className="transition-transform group-hover:translate-x-0.5"
                            />
                          </Link>
                        ) : (
                          <span className="px-3 text-slate-400">—</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className={`grid gap-4 ${GRID_COLUMN_CLASSES[cardsPerRow]}`}>
                {filteredTickets.map((ticket) => {
                  const id = getId(ticket);
                  const ticketNumber = getTicketNumber(ticket);
                  const subject = getSubject(ticket);
                  const category = getCategory(ticket);
                  const priority = getPriority(ticket);
                  const ticketStatus = getStatus(ticket);
                  const pStyle = priorityStyle(priority);
                  const assignedAgent = getAssignedAgent(ticket);
                  const createdDate = formatDate(getCreatedDate(ticket));
                  const updatedDate = formatDate(getUpdatedDate(ticket));

                  return (
                    <article
                      key={id ?? ticketNumber}
                      className="group relative flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_18px_-12px_rgba(15,23,42,0.08)] transition duration-200 hover:border-emerald-200 hover:shadow-[0_12px_28px_-14px_rgba(6,78,59,0.25)]"
                    >
                      {/* Top status rail */}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 top-0 h-1 rounded-t-2xl ${statusRail(ticketStatus)}`}
                      />

                      <div>
                        {/* Card Header: Ticket ID + Action menu */}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold tracking-tight text-slate-700">
                            {ticketNumber}
                          </span>

                          <TicketCardActionMenu
                            id={id}
                            ticketNumber={ticketNumber}
                          />
                        </div>

                        {/* Subject */}
                        <h3 className="mt-2.5 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-slate-900">
                          {id ? (
                            <Link
                              to={`/user/tickets/${id}`}
                              className={`rounded transition hover:text-emerald-700 ${focusRing}`}
                            >
                              {subject}
                            </Link>
                          ) : (
                            subject
                          )}
                        </h3>

                        {/* Status badge + Priority indicator */}
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusStyle(ticketStatus)}`}
                          >
                            {ticketStatus}
                          </span>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset ring-slate-200/70 ${pStyle.text}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${pStyle.dot}`} />
                            {priority}
                          </span>
                        </div>

                        {/* Meta rows */}
                        <dl className="mt-3.5 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <dt className="inline-flex shrink-0 items-center gap-1.5 text-slate-400">
                              <UserRound size={12} />
                              <span>Agent</span>
                            </dt>
                            <dd
                              title={assignedAgent}
                              className={`truncate font-medium ${
                                assignedAgent === "Unassigned"
                                  ? "text-slate-400"
                                  : "text-slate-700"
                              }`}
                            >
                              {assignedAgent}
                            </dd>
                          </div>

                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <dt className="inline-flex shrink-0 items-center gap-1.5 text-slate-400">
                              <CalendarDays size={12} />
                              <span>Created</span>
                            </dt>
                            <dd className="truncate tabular-nums text-slate-600">
                              {createdDate}
                            </dd>
                          </div>

                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <dt className="inline-flex shrink-0 items-center gap-1.5 text-slate-400">
                              <Clock3 size={12} />
                              <span>Updated</span>
                            </dt>
                            <dd className="truncate tabular-nums text-slate-600">
                              {updatedDate}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      {/* Card Footer */}
                      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                        <span
                          title={category}
                          className="max-w-[55%] truncate rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                        >
                          {category}
                        </span>

                        {id ? (
                          <Link
                            to={`/user/tickets/${id}`}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 hover:text-emerald-900 ${focusRing}`}
                          >
                            View
                            <ArrowRight
                              size={13}
                              className="transition-transform group-hover:translate-x-0.5"
                            />
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {filteredTickets.length > 0 && (
              <p className="mt-4 text-center text-xs text-slate-400">
                Showing {filteredTickets.length} of {tickets.length} tickets
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function TicketCardActionMenu({ id, ticketNumber }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const copyText = async (value, label) => {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}`);
    }
  };

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Actions for ticket ${ticketNumber}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 ${focusRing}`}
      >
        <MoreVertical size={15} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-20 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10"
        >
          {id && (
            <Link
              to={`/user/tickets/${id}`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
            >
              <ExternalLink size={13} className="text-slate-400" />
              Open ticket
            </Link>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => copyText(ticketNumber, "Ticket ID")}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <Copy size={13} className="text-slate-400" />
            Copy ticket ID
          </button>

          {id && (
            <button
              type="button"
              role="menuitem"
              onClick={() =>
                copyText(`${window.location.origin}/user/tickets/${id}`, "Ticket link")
              }
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <ArrowRight size={13} className="text-slate-400" />
              Copy link
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function HeaderStat({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-emerald-200 ring-1 ring-white/20">
        {icon}
      </div>

      <div className="leading-none">
        <p className="text-2xl font-semibold tracking-tight">{value}</p>
        <p className="mt-1 text-xs text-emerald-100/70">{label}</p>
      </div>
    </div>
  );
}