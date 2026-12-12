import { Phone, PhoneOff, Video, Users } from "lucide-react";

export default function IncomingCallModal({ incomingCall, onAccept, onReject, busy }) {
  if (!incomingCall) return null;

  const { caller, callType, isGroupCall, conversationName } = incomingCall;
  const callerName = caller?.Name || "Support Agent";
  const initials = callerName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Incoming call"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-3xl border border-indigo-200/80 bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-xl font-semibold text-white ring-4 ring-indigo-100">
          {caller?.Avatar ? (
            <img
              src={caller.Avatar}
              alt={callerName}
              className="h-full w-full object-cover"
            />
          ) : (
            initials || "A"
          )}
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {isGroupCall ? (
            <Users size={13} />
          ) : callType === "VIDEO" ? (
            <Video size={13} />
          ) : (
            <Phone size={13} />
          )}
          <span>
            Incoming {isGroupCall ? "Group " : ""}
            {callType === "VIDEO" ? "Video Call" : "Audio Call"}
          </span>
        </div>

        <h3 className="mt-3 text-xl font-semibold text-slate-900">{callerName}</h3>
        {isGroupCall && conversationName && (
          <p className="mt-1 text-sm text-slate-500">in {conversationName}</p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onReject}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            <PhoneOff size={16} />
            Decline
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onAccept}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {callType === "VIDEO" ? <Video size={16} /> : <Phone size={16} />}
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
