import { useMemo, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  Ticket,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  Users,
  RefreshCw,
  Download,
  CalendarDays,
  Activity,
  Headset,
} from "lucide-react";
import { useAllTicketsQuery } from "../../services/RTK/ticketApi";
import { useGetAgentListQuery } from "../../services/RTK/adminApi";

const normalizeStatus = (raw = "") => {
  const s = String(raw || "open")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return s === "progress" ? "in progress" : s;
};

const normalizePriority = (raw = "") =>
  String(raw || "medium").toLowerCase().trim();

function getCutoffMs(period) {
  const now = Date.now();
  if (period === "today") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return start.getTime();
  }
  if (period === "7days") return now - 7 * 24 * 60 * 60 * 1000;
  if (period === "30days") return now - 30 * 24 * 60 * 60 * 1000;
  return 0;
}

export default function ReportsAnalytics() {
  const [period, setPeriod] = useState("all");

  const {
    data: ticketsData,
    isLoading: loadingTickets,
    isFetching: fetchingTickets,
    refetch: refetchTickets,
  } = useAllTicketsQuery();
  const {
    data: agentsData,
    isLoading: loadingAgents,
    refetch: refetchAgents,
  } = useGetAgentListQuery();

  const allTickets = useMemo(
    () => (Array.isArray(ticketsData?.totalTicket) ? ticketsData.totalTicket : []),
    [ticketsData?.totalTicket]
  );
  const agentsList = useMemo(
    () => (Array.isArray(agentsData?.agents) ? agentsData.agents : []),
    [agentsData?.agents]
  );

  const periodTickets = useMemo(() => {
    const cutoff = getCutoffMs(period);
    if (!cutoff) return allTickets;
    return allTickets.filter((t) => {
      const ts = new Date(t.createdAt || t.CreatedAt || 0).getTime();
      return Number.isFinite(ts) && ts >= cutoff;
    });
  }, [allTickets, period]);

  const report = useMemo(() => {
    const created = periodTickets.length;
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let closed = 0;

    let urgent = 0;
    let high = 0;
    let medium = 0;
    let low = 0;

    let resolvedDurationMs = 0;
    let resolvedTimedCount = 0;

    for (const t of periodTickets) {
      const st = normalizeStatus(t.Status || t.status);
      if (st === "open" || st === "reopened" || st === "pending") open += 1;
      else if (st === "in progress") inProgress += 1;
      else if (st === "resolved") resolved += 1;
      else if (st === "closed") closed += 1;

      const pr = normalizePriority(t.Priority || t.priority);
      if (pr === "urgent" || pr === "critical") urgent += 1;
      else if (pr === "high") high += 1;
      else if (pr === "low") low += 1;
      else medium += 1;

      if (st === "resolved" || st === "closed") {
        const start = new Date(t.createdAt || t.CreatedAt || 0).getTime();
        const end = new Date(t.updatedAt || t.UpdatedAt || 0).getTime();
        if (start > 0 && end >= start) {
          resolvedDurationMs += end - start;
          resolvedTimedCount += 1;
        }
      }
    }

    const resolvedTotal = resolved + closed;
    const pending = open + inProgress;
    const resolution = created > 0 ? Number(((resolvedTotal / created) * 100).toFixed(1)) : 0;

    let avgResolution = "—";
    if (resolvedTimedCount > 0) {
      const avgHrs = resolvedDurationMs / resolvedTimedCount / (1000 * 60 * 60);
      avgResolution =
        avgHrs < 1
          ? `${Math.max(1, Math.round(avgHrs * 60))} min`
          : `${avgHrs.toFixed(1)} hrs`;
    }

    return {
      created,
      resolved: resolvedTotal,
      pending,
      resolution,
      avgResolution,
      agents: agentsList.filter((a) => a.Status !== false).length,
      statusCounts: { open, inProgress, resolved, closed },
      priorityCounts: { urgent, high, medium, low },
    };
  }, [periodTickets, agentsList]);

  const weeklyData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const start = d.getTime();
      const end = start + 24 * 60 * 60 * 1000;
      const label = d.toLocaleDateString("en-IN", { weekday: "short" });

      let createdCount = 0;
      let resolvedCount = 0;
      for (const t of allTickets) {
        const ts = new Date(t.createdAt || t.CreatedAt || 0).getTime();
        if (ts >= start && ts < end) {
          createdCount += 1;
          const st = normalizeStatus(t.Status || t.status);
          if (st === "resolved" || st === "closed") resolvedCount += 1;
        }
      }
      days.push({ day: label, created: createdCount, resolved: resolvedCount });
    }
    return days;
  }, [allTickets]);

  const agentLeaderboard = useMemo(() => {
    const map = new Map();
    for (const a of agentsList) {
      map.set(String(a._id), {
        id: String(a._id),
        name: a.Name || a.Email || "Agent",
        assigned: 0,
        resolved: 0,
      });
    }
    for (const t of periodTickets) {
      const assignedObj = t.AssignedTo || t.assignedTo;
      const aid =
        typeof assignedObj === "object" && assignedObj !== null
          ? String(assignedObj._id || "")
          : String(assignedObj || "");
      if (!aid) continue;
      if (!map.has(aid)) {
        map.set(aid, {
          id: aid,
          name: assignedObj?.Name || assignedObj?.Email || "Agent",
          assigned: 0,
          resolved: 0,
        });
      }
      const rec = map.get(aid);
      rec.assigned += 1;
      const st = normalizeStatus(t.Status || t.status);
      if (st === "resolved" || st === "closed") rec.resolved += 1;
    }
    return Array.from(map.values())
      .filter((a) => a.assigned > 0 || agentsList.some((x) => String(x._id) === a.id))
      .sort((a, b) => b.assigned - a.assigned || b.resolved - a.resolved)
      .slice(0, 8);
  }, [periodTickets, agentsList]);

  const statusData = [
    { label: "Open", value: report.statusCounts.open, color: "bg-amber-400", hex: "#fbbf24" },
    { label: "In Progress", value: report.statusCounts.inProgress, color: "bg-blue-500", hex: "#3b82f6" },
    { label: "Resolved", value: report.statusCounts.resolved, color: "bg-emerald-500", hex: "#10b981" },
    { label: "Closed", value: report.statusCounts.closed, color: "bg-slate-400", hex: "#94a3b8" },
  ];

  const priorityData = [
    { label: "Urgent / Critical", value: report.priorityCounts.urgent, color: "bg-red-500" },
    { label: "High", value: report.priorityCounts.high, color: "bg-orange-500" },
    { label: "Medium", value: report.priorityCounts.medium, color: "bg-amber-400" },
    { label: "Low", value: report.priorityCounts.low, color: "bg-emerald-500" },
  ];

  const maxWeekly = Math.max(
    1,
    ...weeklyData.map((item) => Math.max(item.created, item.resolved))
  );
  const totalStatus = Math.max(
    1,
    statusData.reduce((sum, item) => sum + item.value, 0)
  );
  const totalPriority = Math.max(
    1,
    priorityData.reduce((sum, item) => sum + item.value, 0)
  );

  // Build live conic-gradient stops accurately
  const conicGradient = useMemo(() => {
    const sum = statusData.reduce((acc, s) => acc + s.value, 0);
    if (sum === 0) return "conic-gradient(#e5e7eb 0% 100%)";
    let offset = 0;
    const parts = statusData.map((s) => {
      const start = offset;
      const pct = (s.value / sum) * 100;
      offset += pct;
      return `${s.hex} ${start.toFixed(1)}% ${offset.toFixed(1)}%`;
    });
    return `conic-gradient(${parts.join(", ")})`;
  }, [statusData]);

  const handleRefresh = async () => {
    await Promise.all([refetchTickets(), refetchAgents()]);
  };

  const exportCSV = () => {
    const rows = [
      ["Report Metric", "Value"],
      ["Period", period],
      ["Tickets Created", report.created],
      ["Tickets Resolved/Closed", report.resolved],
      ["Pending Tickets", report.pending],
      ["Resolution Rate", `${report.resolution}%`],
      ["Average Resolution Time", report.avgResolution],
      ["Active Agents", report.agents],
      [],
      ["Agent", "Assigned", "Resolved", "Resolution %"],
      ...agentLeaderboard.map((agent) => [
        agent.name,
        agent.assigned,
        agent.resolved,
        agent.assigned > 0 ? `${Math.round((agent.resolved / agent.assigned) * 100)}%` : "0%",
      ]),
    ];

    const csv = rows
      .map((row) =>
        row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `crm-support-report-${period}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const loading = loadingTickets || loadingAgents;

  return (
    <div className="min-h-full space-y-6 pb-8">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-600">
            <BarChart3 size={17} />
            Live Support Intelligence
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-brand-900 sm:text-4xl">
            Reports & Analytics
          </h1>

          <p className="mt-2 text-sm text-neutral-500 sm:text-base">
            Real-time ticket volume, SLA resolution rate, priority split, and agent productivity.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={fetchingTickets}
            className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-brand-900 transition hover:bg-surface-muted disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={fetchingTickets ? "animate-spin" : ""}
            />
            {fetchingTickets ? "Syncing..." : "Refresh"}
          </button>

          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-brand-900 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-brand-900/20 transition hover:brightness-110"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Period selector */}
      <div className="crm-card flex flex-col justify-between gap-4 rounded-3xl border border-neutral-200/80 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600/10 text-brand-600">
            <CalendarDays size={21} />
          </div>
          <div>
            <p className="font-semibold text-brand-900">Reporting Window</p>
            <p className="mt-1 text-xs text-neutral-500">
              Filter live database counts by time period
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: "All Time", value: "all" },
            { label: "Today", value: "today" },
            { label: "Last 7 Days", value: "7days" },
            { label: "Last 30 Days", value: "30days" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setPeriod(option.value)}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                period === option.value
                  ? "bg-brand-900 text-white shadow-sm"
                  : "border border-neutral-200 bg-white text-neutral-600 hover:bg-surface-muted"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Tickets Created"
          value={loading ? "—" : report.created}
          subtitle="Tickets created in selected window"
          icon={<Ticket size={22} />}
          featured
        />

        <MetricCard
          title="Tickets Resolved"
          value={loading ? "—" : report.resolved}
          subtitle="Resolved & closed tickets"
          icon={<CheckCircle2 size={22} />}
          color="green"
        />

        <MetricCard
          title="Pending Tickets"
          value={loading ? "—" : report.pending}
          subtitle="Open & in-progress queue"
          icon={<Clock3 size={22} />}
          color="amber"
        />

        <MetricCard
          title="Resolution Rate"
          value={loading ? "—" : `${report.resolution}%`}
          subtitle="Share of created tickets resolved"
          icon={<TrendingUp size={22} />}
          color="green"
        />

        <MetricCard
          title="Avg. Resolution Time"
          value={loading ? "—" : report.avgResolution}
          subtitle="Mean duration from creation to update"
          icon={<Activity size={22} />}
          color="blue"
        />

        <MetricCard
          title="Active Support Agents"
          value={loading ? "—" : report.agents}
          subtitle="Enabled support team members"
          icon={<Users size={22} />}
          color="green"
        />
      </div>

      {/* Weekly chart and ticket status */}
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="crm-card rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-brand-900">
                7-Day Ticket Activity
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Daily tickets created versus resolved
              </p>
            </div>

            <div className="flex gap-4 text-xs font-medium text-neutral-600">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
                Created
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b8d8c4]" />
                Resolved
              </span>
            </div>
          </div>

          <div className="mt-8 flex h-64 items-end justify-between gap-2 border-b border-neutral-100 pb-2 sm:gap-4">
            {weeklyData.map((item) => (
              <div
                key={item.day}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
              >
                <div className="mb-3 flex h-full w-full items-end justify-center gap-1.5 sm:gap-2">
                  <div
                    title={`Created: ${item.created}`}
                    className="w-[42%] max-w-8 rounded-t-lg bg-brand-600 transition-all duration-300 hover:opacity-80"
                    style={{
                      height: `${item.created > 0 ? Math.max(8, (item.created / maxWeekly) * 88) : 2}%`,
                    }}
                  />

                  <div
                    title={`Resolved: ${item.resolved}`}
                    className="w-[42%] max-w-8 rounded-t-lg bg-[#b8d8c4] transition-all duration-300 hover:opacity-80"
                    style={{
                      height: `${item.resolved > 0 ? Math.max(8, (item.resolved / maxWeekly) * 88) : 2}%`,
                    }}
                  />
                </div>

                <span className="mt-2 text-xs text-neutral-500">
                  {item.day}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-muted p-4">
              <p className="text-xs text-neutral-500">7-Day Created</p>
              <p className="mt-1 text-xl font-semibold text-brand-900">
                {weeklyData.reduce((sum, item) => sum + item.created, 0)}
              </p>
            </div>

            <div className="rounded-2xl bg-surface-muted p-4">
              <p className="text-xs text-neutral-500">7-Day Resolved</p>
              <p className="mt-1 text-xl font-semibold text-brand-900">
                {weeklyData.reduce((sum, item) => sum + item.resolved, 0)}
              </p>
            </div>
          </div>
        </section>

        <section className="crm-card rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-brand-900">Ticket Status</h2>
            <p className="mt-1 text-sm text-neutral-500">Breakdown by current status</p>
          </div>

          <div className="my-7 flex justify-center">
            <div
              className="flex h-44 w-44 items-center justify-center rounded-full"
              style={{ background: conicGradient }}
            >
              <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                <p className="text-3xl font-semibold text-brand-900">
                  {statusData.reduce((sum, item) => sum + item.value, 0)}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {Math.round((report.statusCounts.resolved / totalStatus) * 100)}% resolved
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {statusData.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                  <span className="text-sm text-neutral-600">{item.label}</span>
                </div>
                <span className="text-sm font-semibold text-brand-900">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Priority and agent performance */}
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="crm-card rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <AlertTriangle size={21} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-brand-900">Priority Analysis</h2>
              <p className="mt-1 text-sm text-neutral-500">Tickets grouped by urgency</p>
            </div>
          </div>

          <div className="mt-7 space-y-5">
            {priorityData.map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-neutral-600">{item.label}</span>
                  <span className="text-sm font-semibold text-brand-900">{item.value}</span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-500`}
                    style={{ width: `${Math.round((item.value / totalPriority) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="crm-card rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600/10 text-brand-600">
              <Headset size={21} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-brand-900">Agent Performance</h2>
              <p className="mt-1 text-sm text-neutral-500">Assigned versus resolved tickets</p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            {agentLeaderboard.length === 0 ? (
              <p className="py-6 text-center text-sm text-neutral-500">
                No agent assignment records in this period yet.
              </p>
            ) : (
              agentLeaderboard.map((agent) => {
                const percentage =
                  agent.assigned > 0
                    ? Math.round((agent.resolved / agent.assigned) * 100)
                    : 0;

                return (
                  <div key={agent.id}>
                    <div className="mb-2 flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-900 text-xs font-bold text-white">
                        {agent.name
                          .split(" ")
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join("")
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-brand-900">
                          {agent.name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {agent.resolved} of {agent.assigned} resolved
                        </p>
                      </div>

                      <span className="text-sm font-semibold text-brand-600">
                        {percentage}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-600 to-[#8dc8a5] transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  icon,
  color = "green",
  featured = false,
}) {
  const iconStyles = {
    green: "bg-brand-600/10 text-brand-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div
      className={`crm-card relative overflow-hidden rounded-3xl p-5 transition duration-200 hover:-translate-y-0.5 sm:p-6 ${
        featured
          ? "bg-gradient-to-br from-brand-600 via-brand-800 to-brand-950 text-white"
          : "border border-neutral-200/80 bg-white text-brand-900 shadow-sm"
      }`}
    >
      {featured && (
        <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full border border-white/10" />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-sm font-medium ${
              featured ? "text-white/80" : "text-neutral-500"
            }`}
          >
            {title}
          </p>

          <p className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">
            {value}
          </p>

          <p
            className={`mt-2 text-xs leading-5 ${
              featured ? "text-emerald-100/80" : "text-neutral-500"
            }`}
          >
            {subtitle}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
            featured
              ? "bg-white text-brand-900"
              : iconStyles[color] || iconStyles.green
          }`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
