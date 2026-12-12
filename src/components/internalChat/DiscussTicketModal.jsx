import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquarePlus, Search, Check, X, Ticket } from "lucide-react";
import toast from "react-hot-toast";
import {
  useCreateTicketCollaborationMutation,
  useSearchChatAgentsQuery,
} from "../../services/RTK/internalChatApi";

export default function DiscussTicketModal({ open, ticket, onClose }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [message, setMessage] = useState("");

  const { data: agentsData, isLoading } = useSearchChatAgentsQuery(search, {
    skip: !open,
  });
  const [createCollab, { isLoading: submitting }] =
    useCreateTicketCollaborationMutation();

  if (!open || !ticket) return null;

  const agents = agentsData?.agents || [];

  const toggleAgent = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedIds.length) {
      toast.error("Please select at least one agent to collaborate.");
      return;
    }

    try {
      const res = await createCollab({
        ticketId: ticket._id,
        targetAgentIds: selectedIds,
        message: message.trim(),
      }).unwrap();

      toast.success(
        "Collaboration invitation sent. Ticket ownership and status remain unchanged."
      );
      setSelectedIds([]);
      setMessage("");
      onClose();
      if (res?.conversation?._id) {
        navigate(`/agent/internal-chat?conversationId=${res.conversation._id}`);
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to send collaboration request.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Discuss ticket with agent"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
              <MessageSquarePlus size={19} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Discuss with Agent / Escalate for Help
              </h2>
              <p className="text-xs text-slate-500">
                Starts an internal ticket discussion without altering assignment or status.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-700 px-2.5 py-1 font-semibold text-white">
            <Ticket size={12} />#{ticket.TicketNumber || ticket._id}
          </span>
          <span className="font-medium text-slate-800">{ticket.Subject}</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Select Agent(s) ({selectedIds.length} selected)
            </label>
            <div className="relative mt-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search support agents by name, email or ID..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/50 p-2">
              {isLoading ? (
                <p className="p-3 text-center text-xs text-slate-500">Loading agents...</p>
              ) : agents.length === 0 ? (
                <p className="p-3 text-center text-xs text-slate-500">No agents found.</p>
              ) : (
                agents.map((agent) => {
                  const selected = selectedIds.includes(agent._id);
                  return (
                    <button
                      key={agent._id}
                      type="button"
                      onClick={() => toggleAgent(agent._id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                        selected
                          ? "bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200"
                          : "hover:bg-white"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              agent.isOnline ? "bg-emerald-500" : "bg-slate-300"
                            }`}
                          />
                          <p className="truncate font-semibold text-slate-900">
                            {agent.Name}
                          </p>
                        </div>
                        <p className="truncate pl-4 text-slate-500">{agent.Email}</p>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          selected
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Explain the Issue / Collaboration Request
            </label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Explain what help or second opinion you need on this ticket..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || selectedIds.length === 0}
              className="rounded-xl bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Send Collaboration Invite"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
