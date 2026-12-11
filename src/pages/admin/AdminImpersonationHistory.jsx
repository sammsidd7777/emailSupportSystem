import { useState } from "react";
import {
  ShieldCheck,
  Search,
  RefreshCw,
  Clock,
  Eye,
  X,
  Activity,
  AlertTriangle,
} from "lucide-react";
import { useGetImpersonationAuditLogsQuery } from "../../services/RTK/impersonationApi";
import ImpersonationStatusBadge from "../../components/impersonation/ImpersonationStatusBadge";

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminImpersonationHistory() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  const { data, isLoading, isFetching, refetch } = useGetImpersonationAuditLogsQuery(
    { status, search },
    { pollingInterval: 10000, skipPollingIfUnfocused: true }
  );

  const records = data?.records || [];
  const summary = data?.summary || {
    total: 0,
    pending: 0,
    active: 0,
    ended: 0,
    rejected: 0,
    revoked: 0,
    expired: 0,
  };

  return (
    <div className="min-h-full space-y-6 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-600">
            <ShieldCheck size={17} />
            Security & Compliance
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-brand-900 sm:text-4xl">
            Impersonation Audit Logs
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            Immutable record of all Admin-to-Agent access requests, approvals, sessions, and actions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-surface-muted disabled:opacity-50"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-neutral-500">Total Requests</p>
          <p className="mt-2 text-3xl font-semibold text-brand-900">{summary.total}</p>
        </div>
        <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-neutral-500">Active Sessions</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-700">{summary.active}</p>
        </div>
        <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-neutral-500">Completed Sessions</p>
          <p className="mt-2 text-3xl font-semibold text-neutral-800">{summary.ended}</p>
        </div>
        <div className="rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-neutral-500">Revoked / Rejected</p>
          <p className="mt-2 text-3xl font-semibold text-rose-600">
            {(summary.revoked || 0) + (summary.rejected || 0)}
          </p>
        </div>
      </div>

      {/* Table card */}
      <div className="overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-neutral-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative sm:w-80">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search admin, agent, or reason..."
              className="w-full rounded-full border border-neutral-200 bg-surface-muted py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-600"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-full border border-neutral-200 bg-surface-muted px-4 py-2.5 text-sm text-neutral-700 outline-none focus:border-brand-600"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Accepted</option>
            <option value="active">Active</option>
            <option value="ended">Ended</option>
            <option value="revoked">Revoked</option>
            <option value="rejected">Rejected</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-14 animate-pulse rounded-2xl bg-neutral-100" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            No impersonation audit records match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-surface-muted text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-4 py-3.5 font-semibold xl:px-5">Admin</th>
                  <th className="px-4 py-3.5 font-semibold xl:px-5">Agent</th>
                  <th className="px-4 py-3.5 font-semibold xl:px-5">Reason</th>
                  <th className="hidden px-4 py-3.5 font-semibold xl:table-cell xl:px-5">Requested / Responded</th>
                  <th className="px-4 py-3.5 font-semibold xl:px-5">Session Window</th>
                  <th className="px-4 py-3.5 font-semibold xl:px-5">Status</th>
                  <th className="px-4 py-3.5 text-right font-semibold xl:px-5">Audit Trail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-surface-muted/40">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-brand-900">{rec.AdminName}</p>
                      <p className="text-xs text-neutral-400">
                        ID: {String(rec.AdminId).slice(-8)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-neutral-900">{rec.AgentName}</p>
                      <p className="text-xs text-neutral-400">
                        ID: {String(rec.AgentId).slice(-8)}
                      </p>
                    </td>
                    <td className="max-w-xs px-5 py-4">
                      <p className="line-clamp-2 text-xs text-neutral-700">{rec.Reason}</p>
                    </td>
                    <td className="hidden px-4 py-3.5 text-xs text-neutral-600 xl:table-cell xl:px-5">
                      <p>Req: {formatDateTime(rec.createdAt)}</p>
                      <p className="mt-0.5 text-neutral-400">
                        Resp: {formatDateTime(rec.RespondedAt)}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-neutral-600">
                      {rec.session ? (
                        <>
                          <p>Start: {formatDateTime(rec.session.StartedAt)}</p>
                          <p className="mt-0.5 text-neutral-400">
                            End: {formatDateTime(rec.session.EndedAt || rec.session.ExpiresAt)}
                          </p>
                        </>
                      ) : (
                        <span className="text-neutral-400">No session</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <ImpersonationStatusBadge status={rec.Status} />
                        {rec.EndReason && (
                          <p className="text-[11px] text-neutral-400">
                            {rec.EndReason.replaceAll("_", " ")}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRecord(rec)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-800 transition hover:border-brand-600/40 hover:bg-brand-600/5"
                      >
                        <Eye size={13} />
                        Timeline ({rec.timeline?.length || 0})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Immutable Audit Trail Modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedRecord(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-neutral-100 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                  Immutable Audit Record
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-brand-900">
                  {selectedRecord.AdminName} → {selectedRecord.AgentName}
                </h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Reason: {selectedRecord.Reason}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="rounded-full p-2 text-neutral-400 hover:bg-surface-muted hover:text-neutral-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 border-b border-neutral-100 bg-surface-muted px-5 py-3 text-xs sm:grid-cols-4">
              <div>
                <span className="text-neutral-400">Admin ID</span>
                <p className="font-mono font-medium text-neutral-800">
                  {String(selectedRecord.AdminId)}
                </p>
              </div>
              <div>
                <span className="text-neutral-400">Agent ID</span>
                <p className="font-mono font-medium text-neutral-800">
                  {String(selectedRecord.AgentId)}
                </p>
              </div>
              <div>
                <span className="text-neutral-400">Expires</span>
                <p className="font-medium text-neutral-800">
                  {formatDateTime(selectedRecord.session?.ExpiresAt)}
                </p>
              </div>
              <div>
                <span className="text-neutral-400">Status</span>
                <div className="mt-0.5">
                  <ImpersonationStatusBadge status={selectedRecord.Status} />
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {(selectedRecord.timeline || []).map((ev) => {
                const blocked = ev.EventType === "sensitive_action_blocked";
                return (
                  <div
                    key={ev._id}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-xs ${
                      blocked
                        ? "border-red-200 bg-red-50/70"
                        : "border-neutral-200/80 bg-white"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                        blocked
                          ? "bg-red-100 text-red-700"
                          : "bg-brand-600/10 text-brand-700"
                      }`}
                    >
                      {blocked ? <AlertTriangle size={14} /> : <Activity size={14} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-neutral-900">
                          {ev.EventType.replaceAll("_", " ").toUpperCase()}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-neutral-400">
                          <Clock size={11} />
                          {formatDateTime(ev.CreatedAt)}
                        </span>
                      </div>
                      {ev.ActionDetails?.description && (
                        <p className="mt-1 font-mono text-[11px] text-neutral-600">
                          {ev.ActionDetails.description}
                          {ev.ActionDetails.statusCode
                            ? ` → HTTP ${ev.ActionDetails.statusCode}`
                            : ""}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
