import React, { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import toast from "react-hot-toast";
import { useEscalateTicketToAdminMutation } from "../../services/RTK/ticketTransferApi";

export default function EscalateToAdminModal({ open, onClose, ticket, onEscalated }) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [priorityLevel, setPriorityLevel] = useState(
    String(ticket?.Priority || "high").toLowerCase()
  );
  const [internalNote, setInternalNote] = useState("");

  const [escalate, { isLoading }] = useEscalateTicketToAdminMutation();

  if (!open || !ticket) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim() || !description.trim()) {
      toast.error("Escalation reason and issue description are required.");
      return;
    }

    try {
      const res = await escalate({
        ticketId: ticket._id,
        reason: reason.trim(),
        description: description.trim(),
        priorityLevel,
        internalNote: internalNote.trim(),
      }).unwrap();
      toast.success(res?.message || "Ticket escalated to Admin.");
      setReason("");
      setDescription("");
      setInternalNote("");
      onEscalated?.(res?.ticket);
      onClose?.();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to escalate ticket.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-3xl border p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              Escalate Ticket {ticket.TicketNumber || ""} to Admin
            </h3>
            <p className="text-xs opacity-70 truncate max-w-md">{ticket.Subject}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-surface-muted"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">
              Escalation Reason <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Policy exception / Engineering L3 sign-off required"
              className="w-full rounded-xl border px-3 py-2 bg-transparent"
              style={{ borderColor: "var(--line)" }}
            />
          </div>

          <div>
            <label className="block font-bold mb-1">
              Description of the Issue <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize troubleshooting completed so far and what Admin decision is needed..."
              className="w-full rounded-xl border px-3 py-2 bg-transparent"
              style={{ borderColor: "var(--line)" }}
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Priority Level</label>
            <select
              value={priorityLevel}
              onChange={(e) => setPriorityLevel(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 bg-surface"
              style={{ borderColor: "var(--line)" }}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label className="block font-bold mb-1">Optional Internal Notes</label>
            <textarea
              rows={2}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Supporting details visible only to Admin & internal staff..."
              className="w-full rounded-xl border px-3 py-2 bg-transparent"
              style={{ borderColor: "var(--line)" }}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border px-4 py-2 text-xs font-medium"
            style={{ borderColor: "var(--line)" }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-55"
          >
            {isLoading ? "Escalating..." : "Escalate to Admin"}
          </button>
        </div>
      </form>
    </div>
  );
}
