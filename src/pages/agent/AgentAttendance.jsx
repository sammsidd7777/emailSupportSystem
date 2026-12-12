import AgentAttendancePanel from "../../components/attendance/AgentAttendancePanel";
import { useGetMyAttendanceQuery } from "../../services/RTK/attendanceApi";

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

export default function AgentAttendance() {
  const { data, isLoading } = useGetMyAttendanceQuery();
  const history = data?.history || [];

  return (
    <div className="min-w-0 space-y-6">
      <header>
        <p className="inline-flex rounded-full bg-white/70 px-3.5 py-1.5 text-xs text-neutral-600">
          Agent Shift Management
        </p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight text-neutral-900">
          Attendance & Availability
        </h1>
        <p className="mt-1.5 text-sm text-neutral-500">
          Manage your shift check-in/check-out with live photo verification and break logs.
        </p>
      </header>

      <AgentAttendancePanel />

      <section className="overflow-hidden rounded-[28px] border border-white/80 bg-white/75 p-5 shadow-xs backdrop-blur">
        <h2 className="text-base font-semibold text-neutral-900">
          My Shift History
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="border-b border-neutral-200 text-neutral-500">
              <tr>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Check-In</th>
                <th className="py-2.5 pr-4">Check-Out</th>
                <th className="py-2.5 pr-4">Breaks</th>
                <th className="py-2.5">Work Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-500">
                    Loading attendance history...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-neutral-400">
                    No attendance records yet.
                  </td>
                </tr>
              ) : (
                history.map((rec) => (
                  <tr key={rec._id}>
                    <td className="py-3 pr-4 font-mono font-medium text-neutral-800">
                      {rec.dateKey}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-semibold text-neutral-700">
                        {rec.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{formatDateTime(rec.checkInAt)}</td>
                    <td className="py-3 pr-4">{formatDateTime(rec.checkOutAt)}</td>
                    <td className="py-3 pr-4">{rec.totalBreakMinutes || 0} min</td>
                    <td className="py-3">{rec.totalWorkMinutes || 0} min</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
