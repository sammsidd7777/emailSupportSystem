import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Ticket,
  FolderOpen,
  CheckCircle2,
  Clock3,
  Plus,
  MessageCircle,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Headset,
  CalendarDays,
} from "lucide-react";

import { useGetMyTicketsQuery } from "../../services/RTK/ticketApi";
import { selectCurrentUser } from "../../services/authSlice";
import { useTheme } from "../../theme/ThemeProvider";
import { GRID_COL_CLASSES } from "../../design/templateRegistry";

const normalizeStatus = (status = "") =>
  String(status).toLowerCase().replaceAll("_", " ").trim();

/* ---------- Design tokens (shared with AdminProfile / UserLayout) ---------- */
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

const cardClass =
  "rounded-3xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)]";

const primaryButton = `inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-900/10 transition duration-200 hover:bg-emerald-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

const UserDashboard = () => {
  const user = useSelector(selectCurrentUser);
  const { layoutConfig = {}, componentConfig = {} } = useTheme();
  const statCols = GRID_COL_CLASSES[layoutConfig.gridLayout] || "grid-cols-2 lg:grid-cols-4";

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetMyTicketsQuery();

  const userName = user?.name || user?.Name || user?.fullName || "there";

  const tickets = Array.isArray(data)
    ? data
    : data?.tickets ??
      data?.data?.tickets ??
      (Array.isArray(data?.data) ? data.data : []);

  const openStatuses = ["open", "pending", "in progress"];
  const resolvedStatuses = ["resolved", "closed"];

  const openTickets = tickets.filter((ticket) =>
    openStatuses.includes(normalizeStatus(ticket.status ?? ticket.Status))
  ).length;

  const resolvedTickets = tickets.filter((ticket) =>
    resolvedStatuses.includes(normalizeStatus(ticket.status ?? ticket.Status))
  ).length;

  const recentTickets = [...tickets]
    .sort(
      (a, b) =>
        new Date(b.updatedAt ?? b.createdAt ?? 0).getTime() -
        new Date(a.updatedAt ?? a.createdAt ?? 0).getTime()
    )
    .slice(0, 5);

  /* ---------- display-only helpers ---------- */
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const resolvedPercent = tickets.length
    ? Math.round((resolvedTickets / tickets.length) * 100)
    : 0;

  const RING_R = 52;
  const RING_C = 2 * Math.PI * RING_R;

  const formatDate = (date) => {
    if (!date) return "—";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "—";
    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusStyle = (status = "") => {
    const styles = {
      open: "bg-blue-50 text-blue-700 ring-blue-200",
      pending: "bg-amber-50 text-amber-700 ring-amber-200",
      "in progress": "bg-violet-50 text-violet-700 ring-violet-200",
      resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      closed: "bg-slate-100 text-slate-600 ring-slate-200",
    };
    return styles[normalizeStatus(status)] || "bg-slate-100 text-slate-600 ring-slate-200";
  };

  const getStatusRail = (status = "") => {
    const rails = {
      open: "bg-blue-400",
      pending: "bg-amber-400",
      "in progress": "bg-violet-400",
      resolved: "bg-emerald-500",
      closed: "bg-slate-300",
    };
    return rails[normalizeStatus(status)] || "bg-slate-300";
  };

  const getPriorityStyle = (priority = "") => {
    const styles = {
      urgent: "bg-red-50 text-red-700 ring-red-200",
      high: "bg-orange-50 text-orange-700 ring-orange-200",
      medium: "bg-amber-50 text-amber-700 ring-amber-200",
      normal: "bg-blue-50 text-blue-700 ring-blue-200",
      low: "bg-slate-100 text-slate-600 ring-slate-200",
    };
    return (
      styles[String(priority).toLowerCase().trim()] ||
      "bg-slate-100 text-slate-600 ring-slate-200"
    );
  };

  const getErrorMessage = () =>
    error?.data?.message ||
    error?.error ||
    error?.message ||
    "Unable to load your tickets. Please try again.";

  return (
    <div className="space-y-8 pb-8">
      {/* ---------- Hero ---------- */}
      <section
        className="relative overflow-hidden rounded-[28px] text-white shadow-[0_20px_50px_-20px_rgba(6,78,59,0.55)]"
        style={{
          backgroundColor: "var(--brand-900)",
          backgroundImage:
            "radial-gradient(circle at 15% 10%, color-mix(in srgb, var(--brand-400) 35%, transparent), transparent 45%), radial-gradient(circle at 90% 90%, color-mix(in srgb, var(--brand-500) 30%, transparent), transparent 42%), linear-gradient(135deg, var(--brand-900), var(--brand-700))",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at 75% 50%, black 15%, transparent 70%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at 75% 50%, black 15%, transparent 70%)",
          }}
        />

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.35fr_1fr] lg:items-center lg:p-10">
          {/* Left: greeting */}
          <div>
            <p className="inline-flex items-center gap-2 text-sm text-emerald-100/80">
              <CalendarDays size={15} className="text-emerald-300" />
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>

            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              {greeting},
              <br />
              {userName}.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-7 text-emerald-50/75 sm:text-base">
              {tickets.length === 0
                ? "You have no requests yet. Tell us what you need and we'll take it from there."
                : openTickets > 0
                  ? `You have ${openTickets} active ${openTickets === 1 ? "request" : "requests"} with our team. Check in any time for replies.`
                  : "All your requests are resolved. Reach out whenever you need us again."}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/user/create-ticket"
                className={`group inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-semibold text-emerald-900 shadow-lg shadow-emerald-950/20 transition duration-200 hover:bg-emerald-50 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
              >
                <Plus size={18} />
                Raise a request
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>

              <Link
                to="/user/my-tickets"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                See all requests
              </Link>
            </div>
          </div>

          {/* Right: resolution ring */}
          <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-xl">
            <div className="flex items-center gap-6">
              <div className="relative h-32 w-32 shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="60"
                    cy="60"
                    r={RING_R}
                    fill="none"
                    stroke="rgba(255,255,255,0.15)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={RING_R}
                    fill="none"
                    stroke="#6ee7b7"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={RING_C}
                    strokeDashoffset={RING_C * (1 - resolvedPercent / 100)}
                    style={{ transition: "stroke-dashoffset 0.8s ease" }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-semibold tracking-tight">
                    {resolvedPercent}%
                  </span>
                  <span className="text-[11px] text-emerald-100/70">resolved</span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                  <span className="text-emerald-50/75">Resolved</span>
                  <span className="ml-auto font-semibold">{resolvedTickets}</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/35" />
                  <span className="text-emerald-50/75">In progress</span>
                  <span className="ml-auto font-semibold">{openTickets}</span>
                </div>

                <div className="flex items-center gap-2.5 border-t border-white/15 pt-3">
                  <Ticket size={14} className="text-emerald-300" />
                  <span className="text-emerald-50/75">All time</span>
                  <span className="ml-auto font-semibold">{tickets.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Loading ---------- */}
      {isLoading && (
        <div className={`flex min-h-64 flex-col items-center justify-center ${cardClass}`}>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
            <LoaderCircle size={30} className="animate-spin text-emerald-700" />
          </div>
          <p className="mt-4 font-semibold text-slate-900">Getting things ready</p>
          <p className="mt-1 text-sm text-slate-500">Pulling in your latest requests...</p>
        </div>
      )}

      {/* ---------- Error ---------- */}
      {!isLoading && isError && (
        <div className={`border-red-200 p-8 text-center ${cardClass}`}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertCircle size={28} />
          </div>

          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            We couldn't load your dashboard
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {getErrorMessage()}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className={`${primaryButton} mt-5`}
          >
            <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
            Retry
          </button>
        </div>
      )}

      {/* ---------- Content ---------- */}
      {!isLoading && !isError && (
        <>
          {/* Overview band */}
          {componentConfig.showStatCards !== false && (
            <section className={`crm-card overflow-hidden ${cardClass}`}>
              <div className={`grid ${statCols} lg:divide-x lg:divide-slate-100`}>
                <OverviewStat
                  label="All requests"
                  value={tickets.length}
                  icon={Ticket}
                  hint="Since you joined"
                  className="border-b border-r border-slate-100 lg:border-b-0 lg:border-r-0"
                />
                <OverviewStat
                  label="Waiting on us"
                  value={openTickets}
                  icon={FolderOpen}
                  hint="Open or in progress"
                  className="border-b border-slate-100 lg:border-b-0"
                />
                <OverviewStat
                  label="Wrapped up"
                  value={resolvedTickets}
                  icon={CheckCircle2}
                  hint="Resolved or closed"
                  className="border-r border-slate-100 lg:border-r-0"
                />
                <OverviewStat
                  label="Latest"
                  value={recentTickets.length}
                  icon={Clock3}
                  hint="Shown below"
                />
              </div>
            </section>
          )}

          {/* Shortcuts */}
          <section>
            <h2 className="mb-4 text-lg font-semibold tracking-tight text-slate-900">
              What would you like to do?
            </h2>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ShortcutTile
                to="/user/create-ticket"
                title="Start a new request"
                description="Describe the problem and our team will pick it up."
                icon={Plus}
                variant="dark"
              />

              <ShortcutTile
                to="/user/my-tickets"
                title="Pick up a conversation"
                description="Read replies and follow progress on past requests."
                icon={MessageCircle}
                variant="light"
              />
            </div>
          </section>

          {/* Latest activity */}
          {componentConfig.showRecentActivity !== false && (
            <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                    Latest activity
                  </h2>
                  {isFetching && (
                    <LoaderCircle size={16} className="animate-spin text-emerald-700" />
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Your five most recently updated requests.
                </p>
              </div>

              <Link
                to="/user/my-tickets"
                className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-emerald-700 transition hover:text-emerald-900 ${focusRing}`}
              >
                View everything
                <ArrowRight size={15} />
              </Link>
            </div>

            {recentTickets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 px-5 py-14 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                  <Headset size={30} />
                </div>

                <h3 className="mt-5 text-base font-semibold text-slate-900">
                  Nothing here yet
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Your requests will show up here once you raise one. It only takes a minute.
                </p>

                <Link to="/user/create-ticket" className={`${primaryButton} mt-5`}>
                  <Plus size={17} />
                  Raise your first request
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {recentTickets.map((ticket) => {
                  const id = ticket._id ?? ticket.id;
                  const status = ticket.status ?? ticket.Status ?? "open";
                  const priority = ticket.priority ?? ticket.Priority ?? "normal";
                  const subject = ticket.subject ?? ticket.Subject ?? "Untitled ticket";
                  const ticketNumber =
                    ticket.ticketNumber ??
                    ticket.TicketNumber ??
                    (id ? `TKT-${String(id).slice(-6).toUpperCase()}` : "—");

                  return (
                    <li
                      key={id ?? ticketNumber}
                      className="group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-slate-200/80 bg-white py-4 pl-6 pr-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-200 hover:border-emerald-200 hover:shadow-[0_12px_30px_-14px_rgba(6,78,59,0.25)] sm:flex-row sm:items-center sm:pr-5"
                    >
                      {/* status rail */}
                      <span
                        className={`absolute inset-y-0 left-0 w-1.5 ${getStatusRail(status)}`}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            {ticketNumber}
                          </span>
                          <span className="text-xs text-slate-400">
                            Opened {formatDate(ticket.createdAt ?? ticket.CreatedAt)}
                          </span>
                        </div>

                        <p className="mt-1.5 truncate text-base font-semibold text-slate-900">
                          {subject}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${getPriorityStyle(priority)}`}
                        >
                          {String(priority).toLowerCase()}
                        </span>

                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${getStatusStyle(status)}`}
                        >
                          {normalizeStatus(status)}
                        </span>

                        {id ? (
                          <Link
                            to={`/user/tickets/${id}`}
                            className={`ml-1 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 hover:text-emerald-900 ${focusRing}`}
                          >
                            Open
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
            )}

            {recentTickets.length > 0 && (
              <p className="mt-4 text-center text-xs text-slate-400">
                Showing {recentTickets.length} of {tickets.length} requests
              </p>
            )}
          </section>
          )}
        </>
      )}
    </div>
  );
};

const OverviewStat = ({ label, value, icon: Icon, hint, className = "" }) => (
  <div className={`p-5 sm:p-6 ${className}`}>
    <div className="flex items-center gap-2 text-sm text-slate-500">
      <Icon size={16} className="text-emerald-700" strokeWidth={2} />
      {label}
    </div>

    <p className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">{value}</p>

    <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
  </div>
);

const ShortcutTile = ({ to, title, description, icon: Icon, variant }) => {
  const dark = variant === "dark";

  return (
    <Link
      to={to}
      className={`group relative overflow-hidden rounded-3xl border p-6 transition duration-200 hover:-translate-y-0.5 ${focusRing} ${
        dark
          ? "border-emerald-800 bg-emerald-900 text-white shadow-[0_18px_40px_-18px_rgba(6,78,59,0.6)] hover:bg-emerald-800"
          : "border-slate-200/80 bg-white text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] hover:border-emerald-200 hover:shadow-[0_14px_36px_-14px_rgba(6,78,59,0.25)]"
      }`}
    >
      {dark && (
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-emerald-400/25 blur-3xl" />
      )}

      <div className="relative flex items-start gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
            dark ? "bg-white text-emerald-800" : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100"
          }`}
        >
          <Icon size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold">{title}</h3>
          <p className={`mt-1 text-sm leading-6 ${dark ? "text-emerald-50/75" : "text-slate-500"}`}>
            {description}
          </p>
        </div>

        <ArrowRight
          size={20}
          className={`mt-1 shrink-0 transition group-hover:translate-x-1 ${
            dark ? "text-emerald-200" : "text-slate-400 group-hover:text-emerald-700"
          }`}
        />
      </div>
    </Link>
  );
};

export default UserDashboard;