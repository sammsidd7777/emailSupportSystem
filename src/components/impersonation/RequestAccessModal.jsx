import { useState } from "react";
import { ShieldCheck, X, Clock, AlertCircle, Send } from "lucide-react";

const QUICK_REASONS = [
  "Investigate a ticket assignment issue",
  "Review customer reply & SLA status",
  "Troubleshoot agent queue visibility",
];

export default function RequestAccessModal({
  open,
  agent,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState("");

  if (!open || !agent) return null;

  const agentName = agent.Name || agent.name || "Support Agent";
  const agentEmail = agent.Email || agent.email || "";
  const initials = agentName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = reason.trim();
    if (cleaned.length < 3) {
      setLocalError("Please enter a reason (at least 3 characters).");
      return;
    }
    setLocalError("");
    onConfirm(cleaned);
  };

  const displayError = localError || errorMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-access-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-neutral-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-neutral-100 p-5 sm:p-6">
          <div>
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-600">
              <ShieldCheck size={14} />
              Approval-Based Access
            </p>
            <h2
              id="request-access-title"
              className="text-xl font-semibold text-brand-900"
            >
              Request Agent Account Access
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              The agent must explicitly approve this request before access begins.
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-2 text-neutral-400 transition hover:bg-surface-muted hover:text-brand-900 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
          <div className="flex items-center gap-3 rounded-2xl border border-neutral-200/80 bg-surface-muted p-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-sm font-bold text-white">
              {initials || "A"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-brand-900">
                {agentName}
              </p>
              <p className="truncate text-xs text-neutral-500">{agentEmail}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-brand-700 shadow-xs">
              <Clock size={12} />
              15 min max
            </span>
          </div>

          <div>
            <label
              htmlFor="access-reason"
              className="mb-2 block text-sm font-semibold text-brand-900"
            >
              Reason for Access <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="access-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setLocalError("");
              }}
              placeholder="Example: Need to investigate a ticket assignment issue."
              className="w-full rounded-2xl border border-neutral-200 bg-surface-muted p-3.5 text-sm text-neutral-800 outline-none transition placeholder:text-neutral-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/10"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    setLocalError("");
                  }}
                  className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium text-neutral-600 transition hover:border-brand-600/50 hover:text-brand-800"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {displayError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-3.5 text-xs leading-relaxed text-emerald-900">
            Sensitive settings (password, email, role, and account deletion) remain
            locked during impersonation, and all actions are recorded in the immutable audit log.
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-surface-muted disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
            >
              <Send size={15} />
              {isSubmitting ? "Sending..." : "Send Access Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
