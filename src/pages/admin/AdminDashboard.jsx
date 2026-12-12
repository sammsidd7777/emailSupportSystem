import { Link } from "react-router-dom";
import {
  Ticket,
  Users,
  Headset,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  ArrowUpRight,
  Inbox,
  Activity,
  CircleAlert,
} from "lucide-react";
import { useGetAdminDashboardQuery } from "../../services/RTK/adminApi";
import { useTheme } from "../../theme/ThemeProvider";
import { GRID_COL_CLASSES } from "../../design/templateRegistry";
import AdminEscalationSection from "../../components/tickets/AdminEscalationSection";


const getValue = (obj, ...keys) => {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null) {
      return obj[key];
    }
  }

  return undefined;
};

const getArray = (...values) => {
  return values.find(Array.isArray) ?? [];
};

const getTicketStatus = (ticket) => {
  const s = String(getValue(ticket, "Status", "status") || "open")
    .toLowerCase()
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\s+/g, " ")
    .trim();
  return s === "progress" ? "in progress" : s;
};

const getTicketPriority = (ticket) =>
  String(getValue(ticket, "Priority", "priority") || "medium")
    .toLowerCase()
    .trim();

const getAssignedAgent = (ticket) =>
  getValue(ticket, "AssignedTo", "assignedTo", "assignedAgent");

const getTicketNumber = (ticket) =>
  getValue(ticket, "TicketNumber", "ticketNumber") ||
  ticket?._id?.slice(-6) ||
  "—";

const getTicketSubject = (ticket) =>
  getValue(ticket, "Subject", "subject") || "Untitled ticket";

const getTicketDate = (ticket) =>
  getValue(ticket, "createdAt", "CreatedAt", "updatedAt", "UpdatedAt");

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

const statusStyles = {
  open: "bg-sky-50 text-sky-700 ring-sky-200",
  reopened: "bg-orange-50 text-orange-700 ring-orange-200",
  pending: "bg-rose-50 text-rose-600 ring-rose-200",
  "in progress": "bg-amber-50 text-amber-700 ring-amber-200",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  closed: "bg-neutral-100 text-neutral-500 ring-neutral-200",
};

const priorityStyles = {
  low: "bg-neutral-100 text-neutral-600",
  medium: "bg-sky-50 text-sky-700",
  high: "bg-orange-50 text-orange-700",
  urgent: "bg-red-50 text-red-700",
};

const greenButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-brand-900 text-sm font-semibold text-white shadow-md shadow-brand-900/20 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 disabled:cursor-not-allowed disabled:opacity-60";

function StatCard({
  label,
  value,
  icon: Icon,
  link,
  loading,
  featured = false,
}) {
  return (
    <Link
      to={link}
      className={`crm-card group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-900/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 sm:p-6 ${
        featured
          ? "bg-gradient-to-br from-brand-600 via-brand-800 to-brand-950 text-white"
          : "bg-white text-brand-900"
      }`}
    >
      {featured && (
        <div className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rounded-full border border-white/10" />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Icon
            size={18}
            className={featured ? "text-brand-200" : "text-brand-600"}
          />
          <p className="text-base font-medium">{label}</p>
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition group-hover:rotate-45 ${
            featured
              ? "bg-white text-brand-900"
              : "border border-brand-900/40 text-brand-900"
          }`}
        >
          <ArrowUpRight size={16} />
        </span>
      </div>

      <p className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl xl:text-5xl">
        {loading ? (
          <span
            className={`inline-block h-11 w-20 animate-pulse rounded-xl ${
              featured ? "bg-white/15" : "bg-neutral-100"
            }`}
          />
        ) : (
          Number(value ?? 0).toLocaleString("en-IN")
        )}
      </p>

      <p
        className={`mt-3 text-xs ${
          featured ? "text-brand-200" : "text-brand-600"
        }`}
      >
        View details
      </p>
    </Link>
  );
}

function AttentionCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  link,
  loading,
}) {
  return (
    <Link
      to={link}
      className="group flex items-center gap-4 rounded-3xl bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-900/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 sm:p-6"
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${color.icon}`}
      >
        <Icon size={22} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-neutral-500">{title}</p>

        <p className="mt-1 text-3xl font-semibold tracking-tight text-brand-900">
          {loading ? "—" : Number(value ?? 0).toLocaleString("en-IN")}
        </p>

        <p className={`mt-1 text-xs ${color.subtitle}`}>{subtitle}</p>
      </div>

      <ArrowRight
        size={17}
        className="shrink-0 text-neutral-300 transition group-hover:translate-x-1 group-hover:text-brand-600"
      />
    </Link>
  );
}

function ResolutionGauge({
  percent,
  resolvedCount,
  closedCount = 0,
  link,
  loading,
}) {
  const safePercent = Math.min(
    100,
    Math.max(0, Math.round(Number(percent) || 0))
  );
  const gaugeLength = Math.PI * 80;

  return (
    <Link
      to={link}
      className="group flex flex-col rounded-3xl bg-white p-5 transition hover:shadow-lg hover:shadow-brand-900/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-medium text-brand-900">
          Resolution rate
        </h3>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-brand-900/40 text-brand-900 transition group-hover:rotate-45">
          <ArrowUpRight size={16} />
        </span>
      </div>

      <div className="relative mx-auto mt-3 w-full max-w-[250px]">
        <svg viewBox="0 0 200 110" className="w-full">
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            className="stroke-line"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            className="stroke-brand-600"
            strokeWidth="22"
            strokeLinecap="round"
            strokeDasharray={`${
              loading ? 0 : (safePercent / 100) * gaugeLength
            } ${gaugeLength}`}
          />
        </svg>

        <div className="absolute inset-x-0 bottom-0 text-center">
          <p className="text-4xl font-semibold tracking-tight text-brand-900">
            {loading ? "—" : `${safePercent}%`}
          </p>
          <p className="text-xs text-brand-600">Resolved</p>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-neutral-500">
        {resolvedCount} resolved · {closedCount} closed
      </p>
    </Link>
  );
}

function ErrorState({ message, onRetry, retrying }) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-red-200 bg-red-50 p-5"
    >
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-white p-2 text-red-600">
          <CircleAlert size={21} />
        </div>

        <div className="flex-1">
          <h2 className="font-semibold text-red-900">
            Dashboard data could not be loaded
          </h2>

          <p className="mt-1 text-sm leading-6 text-red-700">
            {message}
          </p>

          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={retrying ? "animate-spin" : ""}
            />
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { layoutConfig = {}, componentConfig = {} } = useTheme();
  const gridColsCls = GRID_COL_CLASSES[layoutConfig.gridLayout] || "grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";
  const isFeaturedFirst = (layoutConfig.cardArrangement || "featured-first") === "featured-first";

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAdminDashboardQuery();

  /*
   * Expected backend response example:
   * {
   *   success: true,
   *   stats: { totalTickets, totalUsers, supportAgents, ... },
   *   totalTicket: [],
   *   recentTickets: []
   * }
   *
   * Also supports { data: { ...dashboard fields } }.
   */
  const dashboard = response?.data ?? response ?? {};

  const tickets = getArray(
    dashboard.totalTicket,
    dashboard.tickets,
    dashboard.allTickets,
    dashboard.data?.totalTicket,
    dashboard.data?.tickets
  );

  const recentTicketsFromApi = getArray(
    dashboard.recentTickets,
    dashboard.recentTicket,
    dashboard.data?.recentTickets
  );

  const statsFromApi = dashboard.stats ?? dashboard.statistics ?? {};

  const sortedTickets = [...tickets].sort((a, b) => {
    const dateA = new Date(
      getValue(a, "updatedAt", "UpdatedAt", "createdAt", "CreatedAt") || 0
    ).getTime();

    const dateB = new Date(
      getValue(b, "updatedAt", "UpdatedAt", "createdAt", "CreatedAt") || 0
    ).getTime();

    return dateB - dateA;
  });

  const resolvedTickets = tickets.filter(
    (ticket) => getTicketStatus(ticket) === "resolved"
  );

  const closedTickets = tickets.filter(
    (ticket) => getTicketStatus(ticket) === "closed"
  );

  const openTickets = tickets.filter((ticket) =>
    ["open", "reopened"].includes(getTicketStatus(ticket))
  );

  const pendingTickets = tickets.filter((ticket) =>
    ["pending", "in progress"].includes(getTicketStatus(ticket))
  );

  const unassignedTickets = tickets.filter((ticket) => {
    const assigned = getAssignedAgent(ticket);
    const st = getTicketStatus(ticket);

    return (
      (!assigned ||
        assigned === null ||
        (typeof assigned === "string" && !assigned.trim())) &&
      !["resolved", "closed"].includes(st)
    );
  });

  const urgentTickets = tickets.filter(
    (ticket) =>
      ["high", "urgent"].includes(getTicketPriority(ticket)) &&
      !["resolved", "closed"].includes(getTicketStatus(ticket))
  );

  const totalTickets =
    statsFromApi.totalTickets ??
    dashboard.totalCount ??
    tickets.length;

  const totalUsers =
    statsFromApi.totalUsers ??
    dashboard.totalUsers ??
    getArray(dashboard.users, dashboard.data?.users).length;

  const totalAgents =
    statsFromApi.supportAgents ??
    statsFromApi.totalAgents ??
    dashboard.totalAgents ??
    getArray(dashboard.agents, dashboard.data?.agents).length;

  const resolvedCount =
    statsFromApi.resolvedTickets ?? resolvedTickets.length;

  const closedCount =
    statsFromApi.closedTickets ?? closedTickets.length;

  const openCount = statsFromApi.openTickets ?? openTickets.length;

  const pendingCount =
    statsFromApi.pendingInProgress ?? pendingTickets.length;

  const unassignedCount =
    statsFromApi.unassignedTickets ??
    dashboard.unassignedCount ??
    unassignedTickets.length;

  const urgentCount =
    statsFromApi.highUrgentPriority ?? urgentTickets.length;

  const resolutionRate =
    statsFromApi.resolutionRate ??
    (Number(totalTickets) > 0
      ? Math.round(
          ((Number(resolvedCount) + Number(closedCount)) /
            Number(totalTickets)) *
            100
        )
      : 0);

  const recentTickets =
    recentTicketsFromApi.length > 0
      ? recentTicketsFromApi.slice(0, 6)
      : sortedTickets.slice(0, 6);

  const stats = [
    {
      label: "Total Tickets",
      value: totalTickets,
      icon: Ticket,
      link: "/admin/tickets",
    },
    {
      label: "Total Users",
      value: totalUsers,
      icon: Users,
      link: "/admin/users",
    },
    {
      label: "Support Agents",
      value: totalAgents,
      icon: Headset,
      link: "/admin/agents",
    },
    {
      label: "Resolved Tickets",
      value: resolvedCount,
      icon: CheckCircle2,
      link: "/admin/tickets",
    },
    {
      label: "Open Tickets",
      value: openCount,
      icon: Inbox,
      link: "/admin/tickets",
    },
    {
      label: "Pending / In Progress",
      value: pendingCount,
      icon: Clock,
      link: "/admin/tickets",
    },
  ];

  const quickActions = [
    {
      title: "Manage Users",
      description: "View and manage customer accounts.",
      path: "/admin/users",
      icon: Users,
      iconColor: "bg-brand-600/10 text-brand-600",
    },
    {
      title: "Manage Agents",
      description: "View your support team.",
      path: "/admin/agents",
      icon: Headset,
      iconColor: "bg-brand-600/10 text-brand-600",
    },
    {
      title: "Assign Tickets",
      description: "Review tickets awaiting assignment.",
      path: "/admin/unassigned",
      icon: Inbox,
      iconColor: "bg-brand-600/10 text-brand-600",
    },
    {
      title: "Categories",
      description: "Manage ticket categories.",
      path: "/admin/categories",
      icon: Activity,
      iconColor: "bg-brand-600/10 text-brand-600",
    },
  ];

  return (
    <main className="min-h-full">
      <div className="space-y-6">
        {/* Page heading */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-brand-900 sm:text-4xl xl:text-5xl">
              Admin Dashboard
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-500 sm:text-base">
              Monitor tickets, manage customers and support agents, and keep
              track of your support operations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className={`${greenButton} shrink-0 px-6 py-3.5`}
          >
            <RefreshCw
              size={16}
              className={isFetching ? "animate-spin" : ""}
            />
            {isFetching ? "Refreshing..." : "Refresh Data"}
          </button>
        </header>

        {/* Error state */}
        {isError && (
          <ErrorState
            message={
              error?.data?.message ||
              error?.error ||
              error?.message ||
              "Please check the dashboard API route, server and login session."
            }
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        )}

        {/* Statistics */}
        {componentConfig.showStatCards !== false && (
          <section aria-label="Dashboard statistics">
            <div className={`grid gap-4 ${gridColsCls}`}>
              {stats.map((stat, index) => (
                <StatCard
                  key={stat.label}
                  {...stat}
                  featured={isFeaturedFirst && index === 0}
                  loading={isLoading}
                />
              ))}
            </div>

            {!isLoading && !isError && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600">
                <span className="h-2 w-2 rounded-full bg-brand-400" />
                Dashboard connected
              </p>
            )}
          </section>
        )}

        {/* Attention / operational metrics */}
        <section>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-brand-900">
              Needs attention
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Items that may need your action
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="grid gap-4 md:grid-cols-2 lg:col-span-2">
              <AttentionCard
                title="Unassigned Tickets"
                value={unassignedCount}
                subtitle="Waiting for an agent"
                icon={Inbox}
                link="/admin/unassigned"
                loading={isLoading}
                color={{
                  icon: "bg-amber-50 text-amber-600",
                  subtitle: "text-amber-700",
                }}
              />

              <AttentionCard
                title="High / Urgent Priority"
                value={urgentCount}
                subtitle="Review these tickets first"
                icon={AlertTriangle}
                link="/admin/tickets"
                loading={isLoading}
                color={{
                  icon: "bg-red-50 text-red-600",
                  subtitle: "text-red-600",
                }}
              />
            </div>

            {componentConfig.showCharts !== false && (
              <ResolutionGauge
                percent={resolutionRate}
                resolvedCount={resolvedCount}
                closedCount={closedCount}
                link="/admin/tickets"
                loading={isLoading}
              />
            )}
          </div>
        </section>

        {/* Recent tickets */}
        {componentConfig.showTables !== false && (
          <section className="crm-card overflow-hidden bg-white">
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600/10 text-brand-600">
                  <Ticket size={18} />
                </div>
                <h2 className="text-xl font-semibold text-brand-900">
                  Recent Tickets
                </h2>
              </div>

              <p className="mt-2 text-sm text-neutral-500">
                Latest tickets created or updated in the system.
              </p>
            </div>

            <Link
              to="/admin/tickets"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-600/60 px-5 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-brand-600/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50"
            >
              View All Tickets <ArrowRight size={16} />
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-4 p-6 pt-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded-2xl bg-neutral-100"
                />
              ))}
            </div>
          ) : recentTickets.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-600/10 text-brand-600">
                <Ticket size={27} />
              </div>

              <h3 className="mt-4 font-semibold text-neutral-800">
                No tickets available
              </h3>

              <p className="mt-1 text-sm text-neutral-500">
                Customer tickets will appear here when they are created.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto px-3 pb-3 sm:px-4 sm:pb-4">
              <table className="w-full min-w-[660px] text-left text-sm">
                <thead className="bg-surface-muted text-xs text-neutral-500">
                  <tr>
                    <th className="rounded-l-2xl px-4 py-3.5 font-medium xl:px-5">
                      Ticket ID
                    </th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">Subject</th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">Priority</th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">Status</th>
                    <th className="px-4 py-3.5 font-medium xl:px-5">Assigned To</th>
                    <th className="hidden px-4 py-3.5 font-medium xl:table-cell xl:px-5">Created</th>
                    <th className="rounded-r-2xl px-4 py-3.5 font-medium xl:px-5">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-100">
                  {recentTickets.map((ticket, index) => {
                    const status = getTicketStatus(ticket);
                    const priority = getTicketPriority(ticket);
                    const assigned = getAssignedAgent(ticket);

                    const agentName =
                      typeof assigned === "object"
                        ? getValue(assigned, "Name", "name", "Email", "email")
                        : assigned;

                    return (
                      <tr
                        key={ticket._id || getTicketNumber(ticket) || index}
                        className="transition hover:bg-surface-muted"
                      >
                        <td className="whitespace-nowrap px-5 py-4">
                          <span className="rounded-full bg-brand-600/10 px-2.5 py-1 text-xs font-bold text-brand-600">
                            {getTicketNumber(ticket)}
                          </span>
                        </td>

                        <td className="max-w-[240px] px-5 py-4">
                          <p className="truncate font-medium text-brand-900">
                            {getTicketSubject(ticket)}
                          </p>
                          <p className="mt-1 text-xs text-neutral-400">
                            Customer support
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              priorityStyles[priority] ||
                              "bg-neutral-100 text-neutral-600"
                            }`}
                          >
                            {priority}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                              statusStyles[status] ||
                              "bg-neutral-100 text-neutral-500 ring-neutral-200"
                            }`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {status}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-neutral-600">
                          {agentName || "Unassigned"}
                        </td>

                        <td className="hidden whitespace-nowrap px-4 py-3.5 text-neutral-500 xl:table-cell xl:px-5">
                          {formatDate(getTicketDate(ticket))}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <Link
                            to={`/admin/tickets/${ticket._id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-brand-600/50 px-4 py-2 text-xs font-semibold text-brand-900 transition hover:bg-brand-900 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50"
                          >
                            View <ArrowRight size={13} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {isFetching && !isLoading && (
            <div className="bg-brand-600/10 px-5 py-2 text-xs font-medium text-brand-600">
              Updating dashboard data...
            </div>
          )}
        </section>
        )}

        {/* Escalation & Transfer Management */}
        <AdminEscalationSection />

        {/* Quick actions */}
        <section>
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-brand-900">
              Quick Actions
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Jump directly to common admin tasks.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link
                  key={action.path}
                  to={action.path}
                  className="group rounded-3xl bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-900/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full ${action.iconColor}`}
                    >
                      <Icon size={21} />
                    </div>

                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-900/30 text-brand-900 transition group-hover:rotate-45 group-hover:bg-brand-900 group-hover:text-white">
                      <ArrowUpRight size={16} />
                    </span>
                  </div>

                  <h3 className="mt-4 font-semibold text-brand-900">
                    {action.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-neutral-500">
                    {action.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-col gap-2 pt-2 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
          <p>Admin Dashboard · Support Management System</p>

          <p>
            {isFetching
              ? "Syncing data..."
              : "Data is shown from your dashboard API"}
          </p>
        </footer>
      </div>
    </main>
  );
}