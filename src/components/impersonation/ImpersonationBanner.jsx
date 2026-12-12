import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, LogOut, Clock, Eye, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  selectImpersonation,  
  selectIsImpersonating,  
  exitImpersonationSuccess,
} from "../../services/authSlice";
import {
  impersonationApi,
  useExitImpersonationSessionMutation,
} from "../../services/RTK/impersonationApi";
import { agentApi } from "../../services/RTK/agentApi";
import { userApi } from "../../services/RTK/userApi";
import { ticketApi } from "../../services/RTK/ticketApi";

function formatCountdown(expiresAt, nowMs) {
  if (!expiresAt) return "15:00";
  const diffSec = Math.max(
    0,
    Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000)
  );
  const mins = String(Math.floor(diffSec / 60)).padStart(2, "0");
  const secs = String(diffSec % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export default function ImpersonationBanner() {
  const isImpersonating = useSelector(selectIsImpersonating);
  const impersonation = useSelector(selectImpersonation);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [exitSession, { isLoading: isExiting }] =
    useExitImpersonationSessionMutation();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isImpersonating) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isImpersonating]);

  if (!isImpersonating) return null;

  const agentName = impersonation?.agent?.Name || "Support Agent";
  const adminName = impersonation?.admin?.Name || "Administrator";
  const expiresAt = impersonation?.session?.ExpiresAt;
  const remainingMs = expiresAt
    ? Math.max(0, new Date(expiresAt).getTime() - nowMs)
    : 0;
  const urgent = remainingMs <= 2 * 60 * 1000;

  const performExit = async () => {
    try {
      const res = await exitSession().unwrap();
      dispatch(exitImpersonationSuccess(res?.user));
      dispatch(agentApi.util.resetApiState());
      dispatch(userApi.util.resetApiState());
      dispatch(ticketApi.util.resetApiState());
      dispatch(impersonationApi.util.invalidateTags(["AdminImpersonationRequests", "AuditLogs"]));
      setConfirmOpen(false);
      toast.success("Exited Agent View and restored Admin session.");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      toast.error(
        err?.data?.message || err?.message || "Failed to exit agent view."
      );
    }
  };

  return (
    <>
      <div
        role="region"
        aria-label="Active Agent Impersonation Mode"
        className="fixed inset-x-0 top-0 z-[70] border-b-2 border-amber-400 bg-[#1f1606] text-amber-50 shadow-lg"
      >
        <div className="mx-auto flex min-h-[56px] max-w-[1800px] flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:flex-nowrap sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs sm:flex-nowrap sm:gap-2.5 sm:text-sm">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-neutral-950">
              <ShieldAlert size={13} />
              Temporary Agent Access
            </span>

            <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-semibold text-white">
              <Eye size={15} className="shrink-0 text-amber-300" />
              <span className="truncate">Viewing as {agentName}</span>
            </span>

            <span className="hidden shrink-0 text-amber-200/70 lg:inline">·</span>

            <span className="hidden truncate text-amber-200/90 md:inline">
              Admin: {adminName}
            </span>

            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                urgent
                  ? "bg-rose-500/25 text-rose-200"
                  : "bg-white/10 text-amber-200"
              }`}
            >
              <Clock size={12} />
              {formatCountdown(expiresAt, nowMs)}
            </span>
          </div>

          <button
            type="button"
            disabled={isExiting}
            onClick={() => setConfirmOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-neutral-950 transition hover:bg-amber-300 disabled:opacity-60 sm:px-4 sm:text-sm"
          >
            <LogOut size={14} />
            Exit Agent View
          </button>
        </div>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isExiting) setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exit-imp-title"
            className="w-full max-w-md rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                  End Impersonation
                </p>
                <h3 id="exit-imp-title" className="mt-1 text-lg font-semibold">
                  Exit Agent View?
                </h3>
              </div>
              <button
                type="button"
                disabled={isExiting}
                onClick={() => setConfirmOpen(false)}
                className="rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-2 text-sm text-neutral-600">
              You will stop viewing as <strong>{agentName}</strong> and return to your{" "}
              <strong>{adminName}</strong> Admin session. Your exit time will be recorded
              in the audit log.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isExiting}
                onClick={() => setConfirmOpen(false)}
                className="rounded-full border border-neutral-200 px-5 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-100"
              >
                Stay in Agent View
              </button>
              <button
                type="button"
                disabled={isExiting}
                onClick={performExit}
                className="inline-flex items-center gap-2 rounded-full bg-brand-900 px-5 py-2 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
              >
                <LogOut size={15} />
                {isExiting ? "Exiting..." : "Confirm Exit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
