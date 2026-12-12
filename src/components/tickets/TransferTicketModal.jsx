import React, { useMemo, useState } from "react";
import { ArrowRightLeft, CheckCircle2, Search, ShieldAlert, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  useGetEligibleTransferAgentsQuery,
  useTransferTicketToAgentMutation,
} from "../../services/RTK/ticketTransferApi";

const AV_STYLE = {
  AVAILABLE: "bg-emerald-100 text-emerald-800",
  ON_BREAK: "bg-amber-100 text-amber-800",
  CHECKED_OUT: "bg-neutral-200 text-neutral-700",
  LOGGED_IN_NOT_CHECKED_IN: "bg-orange-100 text-orange-800",
  LOGGED_OUT: "bg-rose-100 text-rose-700",
  SESSION_EXPIRED: "bg-rose-100 text-rose-700",
};

export default function TransferTicketModal({ open, onClose, ticket, onTransferred }) {
  const [search, setSearch] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [reason, setReason] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [confirming, setConfirming] = useState(false);

  const { data, isFetching } = useGetEligibleTransferAgentsQuery(undefined, { skip: !open });
  const [transferTicket, { isLoading: transferring }] = useTransferTicketToAgentMutation();

  const agents = useMemo(() => {
    const list = data?.agents || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) =>
        (a.Name || "").toLowerCase().includes(q) ||
        (a.Email || "").toLowerCase().includes(q) ||
        (a.agentCode || "").toLowerCase().includes(q)
    );
  }, [data?.agents, search]);

  const selectedAgent = useMemo(
    () => (data?.agents || []).find((a) => String(a._id) === String(selectedAgentId)) || null,
    [data?.agents, selectedAgentId]
  );

  if (!open || !ticket) return null;

  const resetAndClose = () => {
    setConfirming(false);
    setSelectedAgentId("");
    setReason("");
    setInternalNote("");
    onClose?.();
  };

  const handleConfirmTransfer = async () => {
    if (!selectedAgentId || !reason.trim()) return;
    try {
      const res = await transferTicket({
        ticketId: ticket._id,
        targetAgentId: selectedAgentId,
        reason: reason.trim(),
        internalNote: internalNote.trim(),
      }).unwrap();
      toast.success(res?.message || "Ticket transferred successfully.");
      onTransferred?.(res?.ticket);
      resetAndClose();
    } catch (err) {
      toast.error(err?.data?.message || "Could not complete ticket transfer.");
      setConfirming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-brand-700" />
              Transfer Ticket {ticket.TicketNumber || ""}
            </h3>
            <p className="text-xs opacity-70 truncate max-w-md">{ticket.Subject}</p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-lg p-1.5 hover:bg-surface-muted"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirming && selectedAgent ? (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2 text-amber-950">
              <p className="font-bold flex items-center gap-1.5 text-sm">
                <ShieldAlert className="h-4 w-4" /> Confirm Ticket Ownership Transfer
              </p>
              <p>
                Transfer <strong>{ticket.TicketNumber}</strong> to{" "}
                <strong>{selectedAgent.Name}</strong> ({selectedAgent.agentCode})?
              </p>
              <p>
                <strong>Reason:</strong> {reason}
              </p>
              {internalNote.trim() && (
                <p>
                  <strong>Internal Note:</strong> {internalNote}
                </p>
              )}
              <p className="text-[11px] opacity-80">
                Ownership transfers immediately and this handoff will be logged permanently in the escalation chain.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={transferring}
                onClick={() => setConfirming(false)}
                className="rounded-xl border px-4 py-2 font-medium"
                style={{ borderColor: "var(--line)" }}
              >
                Back
              </button>
              <button
                type="button"
                disabled={transferring}
                onClick={handleConfirmTransfer}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 font-semibold text-white hover:opacity-95 disabled:opacity-55"
              >
                <CheckCircle2 className="h-4 w-4" />
                {transferring ? "Transferring..." : "Confirm Transfer"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold mb-1.5">Select Eligible Receiving Agent</label>
              <div className="relative mb-2">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search agent by name, email, or ID..."
                  className="w-full rounded-xl border pl-8 pr-3 py-2 bg-transparent"
                  style={{ borderColor: "var(--line)" }}
                />
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-2xl border p-2" style={{ borderColor: "var(--line)" }}>
                {isFetching ? (
                  <p className="py-4 text-center opacity-65">Checking live agent availability...</p>
                ) : agents.length === 0 ? (
                  <p className="py-4 text-center opacity-65">No agents found.</p>
                ) : (
                  agents.map((a) => {
                    const eligible = a.availability?.eligibleForTickets;
                    const state = a.availability?.state || "LOGGED_OUT";
                    const selected = String(selectedAgentId) === String(a._id);

                    return (
                      <button
                        key={a._id}
                        type="button"
                        disabled={!eligible}
                        onClick={() => setSelectedAgentId(a._id)}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition disabled:opacity-45 disabled:cursor-not-allowed ${
                          selected ? "border-brand-700 bg-brand-50/50" : "hover:bg-surface-muted"
                        }`}
                        style={!selected ? { borderColor: "var(--line)" } : undefined}
                      >
                        <div className="min-w-0">
                          <p className="font-bold truncate">
                            {a.Name || a.Email}{" "}
                            <span className="font-mono text-[10px] opacity-65">({a.agentCode})</span>
                          </p>
                          <p className="text-[11px] opacity-70 truncate">
                            {eligible ? a.Email : a.availability?.reason || "Unavailable for assignment"}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            AV_STYLE[state] || "bg-neutral-100 text-neutral-700"
                          }`}
                        >
                          {state.replace(/_/g, " ")}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">
                Transfer Reason <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Requires billing tier specialist verification"
                className="w-full rounded-xl border px-3 py-2 bg-transparent"
                style={{ borderColor: "var(--line)" }}
              />
            </div>

            <div>
              <label className="block font-bold mb-1">Optional Internal Note</label>
              <textarea
                rows={2}
                value={internalNote}
                onChange={(e) => setInternalNote(e.target.value)}
                placeholder="Context for receiving agent (hidden from customer)..."
                className="w-full rounded-xl border px-3 py-2 bg-transparent"
                style={{ borderColor: "var(--line)" }}
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-xl border px-4 py-2 font-medium"
                style={{ borderColor: "var(--line)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedAgentId || !reason.trim()}
                onClick={() => setConfirming(true)}
                className="rounded-xl bg-brand-700 px-4 py-2 font-semibold text-white hover:opacity-95 disabled:opacity-50"
              >
                Review & Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
