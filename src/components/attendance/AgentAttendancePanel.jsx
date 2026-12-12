import { useState } from "react";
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

export default function AgentAttendancePanel() {
  const { data, isLoading } = useGetMyAttendanceQuery();
  const [checkInWithPhoto, { isLoading: checkingIn }] = useCheckInWithPhotoMutation();
  const [startBreak, { isLoading: startingBreak }] = useStartBreakMutation();
  const [endBreak, { isLoading: endingBreak }] = useEndBreakMutation();
  const [checkOutWithPhoto, { isLoading: checkingOut }] = useCheckOutWithPhotoMutation();

  const [captureMode, setCaptureMode] = useState(null); // "CHECK_IN" | "CHECK_OUT" | null
  const [breakReason, setBreakReason] = useState("");

  const availability = data?.availability || {
    state: "LOGGED_IN_NOT_CHECKED_IN",
    eligibleForTickets: false,
    reason: "",
  };
  const today = data?.todayAttendance || null;
  const retentionHours = data?.retentionHours || 24;
  const badge = STATE_BADGES[availability.state] || STATE_BADGES.LOGGED_IN_NOT_CHECKED_IN;

  const handlePhotoConfirm = async (photoData) => {
    if (captureMode === "CHECK_IN") {
      const res = await checkInWithPhoto({ photoData }).unwrap();
      toast.success(res?.message || "Checked in successfully.");
      setCaptureMode(null);
    } else if (captureMode === "CHECK_OUT") {
      const res = await checkOutWithPhoto({ photoData }).unwrap();
      toast.success(res?.message || "Checked out successfully.");
      setCaptureMode(null);
    }
  };

  const handleStartBreak = async () => {
    try {
      const res = await startBreak({ reason: breakReason.trim() }).unwrap();
      toast.success(res?.message || "Break started.");
      setBreakReason("");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to start break.");
    }
  };

  const handleEndBreak = async () => {
    try {
      const res = await endBreak().unwrap();
      toast.success(res?.message || "Break ended.");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to end break.");
    }
  };

  return (
    <section className="rounded-3xl border border-white/80 bg-white/75 p-5 shadow-[0_6px_26px_rgba(120,110,160,0.08)] backdrop-blur">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold text-neutral-900">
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

          <p className="text-xs text-neutral-500">
            {isLoading
              ? "Loading attendance status..."
              : availability.reason ||
                "Live camera verification is required for Check-In and Check-Out."}
          </p>

          {today && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-neutral-600">
              <span className="inline-flex items-center gap-1">
                <LogIn size={13} className="text-emerald-600" />
                Checked in: <strong>{fmtTime(today.checkInAt)}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Coffee size={13} className="text-amber-600" />
                Break total: <strong>{today.totalBreakMinutes || 0} min</strong>
              </span>
              {today.checkOutAt && (
                <span className="inline-flex items-center gap-1">
                  <LogOut size={13} className="text-slate-600" />
                  Checked out: <strong>{fmtTime(today.checkOutAt)}</strong>
                </span>
              )}
              {today.checkOutAt && (
                <span className="inline-flex items-center gap-1">
                  <Clock3 size={13} className="text-indigo-600" />
                  Work: <strong>{today.totalWorkMinutes || 0} min</strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {availability.state === "LOGGED_IN_NOT_CHECKED_IN" && (
            <button
              type="button"
              onClick={() => setCaptureMode("CHECK_IN")}
              className="inline-flex items-center gap-2 rounded-full bg-brand-900 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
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
                className="w-40 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-indigo-400"
              />
              <button
                type="button"
                disabled={startingBreak}
                onClick={handleStartBreak}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
              >
                <Coffee size={14} />
                {startingBreak ? "Starting..." : "Start Break"}
              </button>
              <button
                type="button"
                onClick={() => setCaptureMode("CHECK_OUT")}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700"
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
                disabled={endingBreak}
                onClick={handleEndBreak}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 size={14} />
                {endingBreak ? "Ending..." : "End Break"}
              </button>
              <button
                type="button"
                onClick={() => setCaptureMode("CHECK_OUT")}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Camera size={14} />
                Check Out
              </button>
            </>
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
