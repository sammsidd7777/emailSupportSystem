import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Camera,
  Coffee,
  LogIn,
  LogOut,
  CheckCircle2,
  Clock3,
  AlertCircle,
} from "lucide-react";
import {
  useGetMyAttendanceQuery,
  useCheckInWithPhotoMutation,
  useStartBreakMutation,
  useEndBreakMutation,
  useCheckOutWithPhotoMutation,
} from "../../services/RTK/attendanceApi";
import PhotoCaptureModal from "./PhotoCaptureModal";

const STATE_BADGES = {
  AVAILABLE: {
    label: "Available for Tickets",
    cls: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  },
  ON_BREAK: {
    label: "On Break",
    cls: "bg-amber-100 text-amber-800 ring-amber-200",
  },
  LOGGED_IN_NOT_CHECKED_IN: {
    label: "Check-In Required",
    cls: "bg-sky-100 text-sky-800 ring-sky-200",
  },
  CHECKED_OUT: {
    label: "Checked Out",
    cls: "bg-slate-200 text-slate-700 ring-slate-300",
  },
  LOGGED_OUT: {
    label: "Logged Out",
    cls: "bg-rose-100 text-rose-700 ring-rose-200",
  },
  SESSION_EXPIRED: {
    label: "Session Expired",
    cls: "bg-rose-100 text-rose-700 ring-rose-200",
  },
};

function fmtTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function fmtMinutes(totalMins) {
  const mins = Math.max(0, Math.round(Number(totalMins) || 0));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function AgentAttendancePanel() {
  const { data, isLoading, isFetching, refetch } = useGetMyAttendanceQuery();
  const [checkInWithPhoto, { isLoading: checkingIn }] = useCheckInWithPhotoMutation();
  const [startBreak, { isLoading: startingBreak }] = useStartBreakMutation();
  const [endBreak, { isLoading: endingBreak }] = useEndBreakMutation();
  const [checkOutWithPhoto, { isLoading: checkingOut }] = useCheckOutWithPhotoMutation();

  const [captureMode, setCaptureMode] = useState(null); // "CHECK_IN" | "CHECK_OUT" | null
  const [breakReason, setBreakReason] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const availability = data?.availability || {
    state: "LOGGED_IN_NOT_CHECKED_IN",
    eligibleForTickets: false,
    reason: "",
  };
  const today = data?.todayAttendance || null;
  const retentionHours = data?.retentionHours || 24;
  const badge = STATE_BADGES[availability.state] || STATE_BADGES.LOGGED_IN_NOT_CHECKED_IN;

  const isActiveShift =
    Boolean(today?.checkInAt) &&
    !today?.checkOutAt &&
    ["AVAILABLE", "ON_BREAK"].includes(availability.state);

  useEffect(() => {
    if (!isActiveShift) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, [isActiveShift]);

  const busy = isLoading || isFetching || checkingIn || checkingOut || startingBreak || endingBreak;

  // Compute live elapsed working duration when shift is open, or use confirmed totalWorkMinutes after checkout.
  let displayedWorkMinutes = today?.totalWorkMinutes || 0;
  let displayedBreakMinutes = today?.totalBreakMinutes || 0;
  if (today?.checkInAt && !today?.checkOutAt) {
    const checkInMs = new Date(today.checkInAt).getTime();
    if (!Number.isNaN(checkInMs)) {
      const openBreak = Array.isArray(today.breaks)
        ? [...today.breaks].reverse().find((b) => !b.endedAt)
        : null;
      const openBreakMins = openBreak
        ? Math.max(0, Math.round((nowMs - new Date(openBreak.startedAt).getTime()) / 60000))
        : 0;
      displayedBreakMinutes = (today.totalBreakMinutes || 0) + openBreakMins;
      const grossMins = Math.max(0, Math.round((nowMs - checkInMs) / 60000));
      displayedWorkMinutes = Math.max(0, grossMins - displayedBreakMinutes);
    }
  }

  const handlePhotoConfirm = async (photoData) => {
    if (captureMode === "CHECK_IN") {
      const res = await checkInWithPhoto({ photoData }).unwrap();
      toast.success(res?.message || "Checked in successfully.");
      setCaptureMode(null);
      refetch();
    } else if (captureMode === "CHECK_OUT") {
      const res = await checkOutWithPhoto({ photoData }).unwrap();
      toast.success(res?.message || "Checked out successfully.");
      setCaptureMode(null);
      refetch();
    }
  };

  const handleStartBreak = async () => {
    try {
      const res = await startBreak({ reason: breakReason.trim() }).unwrap();
      toast.success(res?.message || "Break started.");
      setBreakReason("");
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to start break.");
    }
  };

  const handleEndBreak = async () => {
    try {
      const res = await endBreak().unwrap();
      toast.success(res?.message || "Break ended.");
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to end break.");
    }
  };

  return (
    <section className="crm-card rounded-[28px] border border-white/80 bg-white/75 p-5 shadow-[0_6px_26px_rgba(120,110,160,0.08)] backdrop-blur sm:p-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold text-neutral-900 sm:text-lg">
              Shift Attendance & Availability
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${badge.cls}`}
            >
              {availability.eligibleForTickets ? (
                <CheckCircle2 size={13} />
              ) : (
                <AlertCircle size={13} />
              )}
              {badge.label}
            </span>
          </div>

          <p className="text-xs leading-5 text-neutral-500">
            {isLoading
              ? "Loading attendance status..."
              : availability.reason ||
                "Live camera verification is required for Check-In and Check-Out."}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-neutral-600">
            <span className="inline-flex items-center gap-1.5">
              <LogIn size={13} className="text-emerald-600" />
              Check-In: <strong className="text-neutral-900">{fmtTime(today?.checkInAt)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LogOut size={13} className="text-slate-600" />
              Check-Out: <strong className="text-neutral-900">{fmtTime(today?.checkOutAt)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={13} className="text-indigo-600" />
              Work Time:{" "}
              <strong className="text-neutral-900">
                {today?.checkInAt ? fmtMinutes(displayedWorkMinutes) : "—"}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Coffee size={13} className="text-amber-600" />
              Break:{" "}
              <strong className="text-neutral-900">
                {today?.checkInAt ? fmtMinutes(displayedBreakMinutes) : "—"}
              </strong>
            </span>
          </div>
        </div>

        {/* Actions driven strictly by server-confirmed attendance state */}
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {availability.state === "LOGGED_IN_NOT_CHECKED_IN" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setCaptureMode("CHECK_IN")}
              className="inline-flex items-center gap-2 rounded-full bg-brand-900 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
            >
              <Camera size={15} />
              Check In with Photo
            </button>
          )}

          {availability.state === "AVAILABLE" && (
            <>
              <input
                type="text"
                value={breakReason}
                onChange={(e) => setBreakReason(e.target.value)}
                placeholder="Break reason (optional)"
                aria-label="Break reason"
                className="w-40 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                disabled={busy}
                onClick={handleStartBreak}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
              >
                <Coffee size={14} />
                {startingBreak ? "Starting..." : "Start Break"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setCaptureMode("CHECK_OUT")}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                <Camera size={14} />
                Check Out with Photo
              </button>
            </>
          )}

          {availability.state === "ON_BREAK" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleEndBreak}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 size={14} />
                {endingBreak ? "Ending..." : "End Break"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setCaptureMode("CHECK_OUT")}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
              >
                <Camera size={14} />
                Check Out
              </button>
            </>
          )}

          {availability.state === "CHECKED_OUT" && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600">
              <CheckCircle2 size={14} className="text-slate-500" />
              Shift Completed
            </span>
          )}
        </div>
      </div>

      <PhotoCaptureModal
        key={captureMode || "closed"}
        open={Boolean(captureMode)}
        mode={captureMode || "CHECK_IN"}
        retentionHours={retentionHours}
        submitting={checkingIn || checkingOut}
        onConfirm={handlePhotoConfirm}
        onClose={() => setCaptureMode(null)}
      />
    </section>
  );
}
