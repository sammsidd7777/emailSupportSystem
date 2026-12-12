import { useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import {
  Camera,
  CheckCircle2,
  Clock3,
  Coffee,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Settings,
  Trash2,
  UserCheck,
  Users,
  X,
  AlertCircle,
} from "lucide-react";
import { API_URL } from "../../services/api";
import {
  useGetAdminAttendanceOverviewQuery,
  useGetAdminAttendanceHistoryQuery,
  useGetAttendanceSettingsQuery,
  useUpdateAttendanceSettingsMutation,
  useTriggerPhotoCleanupMutation,
} from "../../services/RTK/attendanceApi";

const AVAILABILITY_META = {
  AVAILABLE: {
    label: "Available",
    cls: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  },
  ON_BREAK: {
    label: "On Break",
    cls: "bg-amber-100 text-amber-800 ring-amber-200",
  },
  LOGGED_IN_NOT_CHECKED_IN: {
    label: "Not Checked In",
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

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function PhotoCell({ photo, label, onView }) {
  if (!photo) {
    return <span className="text-xs text-slate-400">Not captured</span>;
  }
  if (photo.expired) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200">
        <Clock3 size={11} />
        Photo expired
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onView({ ...photo, label })}
      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
    >
      <Camera size={12} />
      <span>View {label}</span>
    </button>
  );
}

export default function AdminAttendance() {
  const [tab, setTab] = useState("overview"); // overview | history | settings
  const [selectedDate, setSelectedDate] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [retentionInput, setRetentionInput] = useState("");

  const {
    data: overviewData,
    isLoading: loadingOverview,
    isFetching: fetchingOverview,
    refetch: refetchOverview,
  } = useGetAdminAttendanceOverviewQuery(selectedDate || undefined);

  const {
    data: historyData,
    isLoading: loadingHistory,
    refetch: refetchHistory,
  } = useGetAdminAttendanceHistoryQuery(
    { date: selectedDate || undefined },
    { skip: tab !== "history" }
  );

  const { data: settingsData } = useGetAttendanceSettingsQuery();
  const [updateSettings, { isLoading: savingSettings }] =
    useUpdateAttendanceSettingsMutation();
  const [triggerCleanup, { isLoading: cleaningUp }] =
    useTriggerPhotoCleanupMutation();

  const agentRows = overviewData?.agents || [];
  const historyRecords = historyData?.records || [];
  const currentRetention =
    settingsData?.photoRetentionHours ?? overviewData?.retentionHours ?? 24;

  const counts = {
    total: agentRows.length,
    available: agentRows.filter((r) => r.availability?.state === "AVAILABLE").length,
    onBreak: agentRows.filter((r) => r.availability?.state === "ON_BREAK").length,
    checkedOut: agentRows.filter((r) => r.availability?.state === "CHECKED_OUT").length,
    offlineOrPending: agentRows.filter((r) =>
      ["LOGGED_OUT", "SESSION_EXPIRED", "LOGGED_IN_NOT_CHECKED_IN"].includes(
        r.availability?.state
      )
    ).length,
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const hours = Number(retentionInput || currentRetention);
    if (!Number.isFinite(hours) || hours < 1 || hours > 720) {
      toast.error("Enter a valid retention period between 1 and 720 hours.");
      return;
    }
    try {
      const res = await updateSettings({ photoRetentionHours: hours }).unwrap();
      toast.success(res?.message || "Retention policy saved.");
      setRetentionInput("");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update retention setting.");
    }
  };

  const handleRunCleanup = async () => {
    try {
      const res = await triggerCleanup().unwrap();
      toast.success(
        `Cleanup finished: ${res.deletedCount || 0} expired photo(s) deleted.`
      );
    } catch (err) {
      toast.error(err?.data?.message || "Cleanup failed.");
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-emerald-200">
            <UserCheck size={14} />
            <span>Real-Time Attendance & Eligibility</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Agent Attendance Monitor
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track live Agent availability states, verify temporary check-in/check-out photos, and review shift history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Filter by date"
            className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-600"
          />

          <button
            type="button"
            onClick={() => {
              refetchOverview();
              if (tab === "history") refetchHistory();
            }}
            disabled={fetchingOverview}
            className="inline-flex items-center gap-2 rounded-2xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-800 disabled:opacity-60 sm:text-sm"
          >
            <RefreshCw size={15} className={fetchingOverview ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <MetricCard label="Total Agents" value={counts.total} icon={Users} tone="slate" />
        <MetricCard label="Available" value={counts.available} icon={CheckCircle2} tone="emerald" />
        <MetricCard label="On Break" value={counts.onBreak} icon={Coffee} tone="amber" />
        <MetricCard label="Checked Out" value={counts.checkedOut} icon={LogOut} tone="slate" />
        <MetricCard
          label="Not Checked In / Out"
          value={counts.offlineOrPending}
          icon={AlertCircle}
          tone="sky"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "overview", label: "Live Overview & Photos", icon: Camera },
          { key: "history", label: "Attendance History", icon: Clock3 },
          { key: "settings", label: "Retention & Cleanup", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-brand-700 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon size={15} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Agent</th>
                  <th className="px-4 py-3.5">Centralized Status</th>
                  <th className="px-4 py-3.5">Check-In</th>
                  <th className="px-4 py-3.5">Check-In Photo</th>
                  <th className="px-4 py-3.5">Check-Out</th>
                  <th className="px-4 py-3.5">Check-Out Photo</th>
                  <th className="px-4 py-3.5">Breaks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingOverview ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-500">
                      Loading agent attendance...
                    </td>
                  </tr>
                ) : agentRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-400">
                      No support agents found.
                    </td>
                  </tr>
                ) : (
                  agentRows.map(({ agent, availability, attendance }) => {
                    const meta =
                      AVAILABILITY_META[availability?.state] ||
                      AVAILABILITY_META.LOGGED_OUT;

                    return (
                      <tr key={agent._id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{agent.Name}</p>
                          <p className="text-xs text-slate-500">{agent.Email}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            title={availability?.reason}
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {formatDateTime(attendance?.checkInAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <PhotoCell
                            photo={attendance?.checkInPhoto}
                            label="Check-In"
                            onView={setPreviewPhoto}
                          />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {formatDateTime(attendance?.checkOutAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <PhotoCell
                            photo={attendance?.checkOutPhoto}
                            label="Check-Out"
                            onView={setPreviewPhoto}
                          />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {attendance ? `${attendance.totalBreakMinutes || 0} min` : "—"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "history" && (
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Agent</th>
                  <th className="px-4 py-3.5">Check-In</th>
                  <th className="px-4 py-3.5">Check-Out</th>
                  <th className="px-4 py-3.5">Work / Break</th>
                  <th className="px-4 py-3.5">In Photo</th>
                  <th className="px-4 py-3.5">Out Photo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingHistory ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-500">
                      Loading attendance history...
                    </td>
                  </tr>
                ) : historyRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-400">
                      No attendance history records found.
                    </td>
                  </tr>
                ) : (
                  historyRecords.map((rec) => (
                    <tr key={rec._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                        {rec.dateKey}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {rec.agentId?.Name || "Agent"}
                        </p>
                        <p className="text-xs text-slate-500">{rec.agentId?.Email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDateTime(rec.checkInAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDateTime(rec.checkOutAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {rec.totalWorkMinutes || 0}m work · {rec.totalBreakMinutes || 0}m break
                      </td>
                      <td className="px-4 py-3.5">
                        <PhotoCell
                          photo={rec.checkInPhoto}
                          label="Check-In"
                          onView={setPreviewPhoto}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <PhotoCell
                          photo={rec.checkOutPhoto}
                          label="Check-Out"
                          onView={setPreviewPhoto}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "settings" && (
        <section className="grid gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:grid-cols-2">
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Temporary Photo Retention Policy
            </h2>
            <p className="text-xs leading-5 text-slate-500">
              Check-in and check-out photos are stored in private temporary storage and deleted automatically once expired. Attendance records remain intact.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Retention Period (Hours, default 24)
              </label>
              <input
                type="number"
                min={1}
                max={720}
                value={retentionInput || currentRetention}
                onChange={(e) => setRetentionInput(e.target.value)}
                className="mt-1.5 w-44 rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="rounded-xl bg-brand-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {savingSettings ? "Saving..." : "Save Retention Policy"}
            </button>
          </form>

          <div className="space-y-4 border-t border-slate-100 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <h2 className="text-base font-semibold text-slate-900">
              Scheduled Expired Photo Cleanup
            </h2>
            <p className="text-xs leading-5 text-slate-500">
              The backend scheduled job automatically removes expired files from disk every 5 minutes and marks expired DB entries cleanly.
            </p>
            <button
              type="button"
              disabled={cleaningUp}
              onClick={handleRunCleanup}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
            >
              <Trash2 size={14} />
              {cleaningUp ? "Running Cleanup..." : "Run Expired Photo Cleanup Now"}
            </button>
          </div>
        </section>
      )}

      {/* Photo Lightbox Modal */}
      {previewPhoto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Attendance photo preview"
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          >
            <div
              className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
              style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {previewPhoto.label} Verification Photo
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Captured: {formatDateTime(previewPhoto.capturedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close photo preview"
                  onClick={() => setPreviewPhoto(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="bg-slate-950 p-3">
                <img
                  src={`${API_URL}${previewPhoto.viewUrl}`}
                  alt={`${previewPhoto.label} verification`}
                  className="max-h-[420px] w-full rounded-2xl object-contain"
                />
              </div>

              <div className="flex items-center justify-between gap-2 bg-slate-50 px-5 py-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <ShieldAlert size={13} className="text-emerald-700" />
                  Auto-deletes: {formatDateTime(previewPhoto.expiresAt)}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(null)}
                  className="rounded-lg bg-white px-3 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, tone }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-xl ${
            tones[tone] || tones.slate
          }`}
        >
          <Icon size={15} />
        </span>
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}
