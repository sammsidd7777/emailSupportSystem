import { useEffect, useState } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { selectIsImpersonating } from "../../services/authSlice";
import {
  useGetAgentImpersonationRequestsQuery,
  useRespondToImpersonationRequestMutation,
  useRevokeImpersonationSessionMutation,
} from "../../services/RTK/impersonationApi";

function formatRemaining(targetDate, nowMs) {
  if (!targetDate) return "—";
  const diffSec = Math.max(
    0,
    Math.floor((new Date(targetDate).getTime() - nowMs) / 1000)
  );
  const mins = String(Math.floor(diffSec / 60)).padStart(2, "0");
  const secs = String(diffSec % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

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

export default function AgentAccessRequestsPanel() {
  const isImpersonating = useSelector(selectIsImpersonating);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyRequestId, setBusyRequestId] = useState(null);
  const [confirmRevokeSession, setConfirmRevokeSession] = useState(null);

  const { data } = useGetAgentImpersonationRequestsQuery(undefined, {
    pollingInterval: 5000,
    skip: isImpersonating,
    skipPollingIfUnfocused: true,
  });

  const [respondToRequest] = useRespondToImpersonationRequestMutation();
  const [revokeSession, { isLoading: revoking }] =
    useRevokeImpersonationSessionMutation();

  const pendingRequests = data?.pendingRequests || [];
  const activeSession = data?.activeSession || null;

  useEffect(() => {
    if (!pendingRequests.length && !activeSession) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pendingRequests.length, activeSession]);

  if (isImpersonating || (!pendingRequests.length && !activeSession)) {
    return null;
  }

  const handleRespond = async (requestId, action) => {
    try {
      setBusyRequestId(requestId);
      await respondToRequest({ requestId, action }).unwrap();
      toast.success(
        action === "accept"
          ? "Access request approved. Admin can now view your workspace."
          : "Access request rejected."
      );
    } catch (err) {
      toast.error(
        err?.data?.message || err?.message || "Failed to update access request."
      );
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRevoke = async () => {
    if (!confirmRevokeSession) return;
    try {
      await revokeSession(confirmRevokeSession._id).unwrap();
      setConfirmRevokeSession(null);
      toast.success("Admin temporary access revoked immediately.");
    } catch (err) {
      toast.error(
        err?.data?.message || err?.message || "Failed to revoke active session."
      );
    }
  };

  return (
    <div className="space-y-4">
      {activeSession && (
        <section className="rounded-3xl border-2 border-indigo-300 bg-indigo-50/90 p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                <ShieldCheck size={21} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Active Admin Session
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                    <Clock size={12} />
                    {formatRemaining(activeSession.ExpiresAt, nowMs)} remaining
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-neutral-900">
                  Admin {activeSession.AdminName} is currently viewing your workspace
                </h3>
                <p className="mt-1 text-xs text-neutral-600">
                  Reason: {activeSession.Reason} · Started{" "}
                  {formatDateTime(activeSession.StartedAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmRevokeSession(activeSession)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              <XCircle size={16} />
              Revoke Access
            </button>
          </div>
        </section>
      )}

      {pendingRequests.map((req) => {
        const initials = String(req.AdminName || "A")
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0])
          .join("")
          .toUpperCase();
        const busy = busyRequestId === req._id;

        return (
          <section
            key={req._id}
            className="rounded-3xl border border-blue-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                {req.AdminAvatar ? (
                  <img
                    src={req.AdminAvatar}
                    alt={req.AdminName}
                    className="h-12 w-12 shrink-0 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-900 text-sm font-bold text-white">
                    {initials || "AD"}
                  </div>
                )}

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      <ShieldAlert size={12} />
                      Access Approval Needed
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      <Clock size={12} />
                      Expires in {formatRemaining(req.RequestExpiresAt, nowMs)}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-neutral-900">
                    {req.AdminName} requested temporary access to your account
                  </h3>

                  <p className="text-xs text-neutral-500">
                    {req.AdminEmail ? `${req.AdminEmail} · ` : ""}
                    Requested on {formatDateTime(req.createdAt)}
                  </p>

                  <div className="rounded-2xl border border-neutral-200/80 bg-surface-muted px-3.5 py-2.5 text-sm text-neutral-800">
                    <span className="font-semibold text-neutral-600">Reason: </span>
                    {req.Reason}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRespond(req._id, "reject")}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                >
                  <XCircle size={16} />
                  Reject Request
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRespond(req._id, "accept")}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
                >
                  <CheckCircle2 size={16} />
                  {busy ? "Processing..." : "Accept Request"}
                </button>
              </div>
            </div>
          </section>
        );
      })}

      {/* Revoke confirmation dialog */}
      {confirmRevokeSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !revoking) {
              setConfirmRevokeSession(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl border border-neutral-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-neutral-900">
                  Revoke Admin Access?
                </h3>
                <p className="mt-1 text-sm text-neutral-600">
                  This immediately terminates {confirmRevokeSession.AdminName}&apos;s
                  temporary access session and logs the revocation.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={revoking}
                onClick={() => setConfirmRevokeSession(null)}
                className="rounded-full border border-neutral-200 px-5 py-2 text-sm font-semibold text-neutral-700 hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={revoking}
                onClick={handleRevoke}
                className="rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {revoking ? "Revoking..." : "Yes, Revoke Access"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
