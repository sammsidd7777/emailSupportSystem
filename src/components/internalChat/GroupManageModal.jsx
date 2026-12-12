import { useState } from "react";
import { Settings2, UserPlus, X, Search, Check } from "lucide-react";
import toast from "react-hot-toast";
import {
  useAddGroupMembersMutation,
  useSearchChatAgentsQuery,
  useUpdateGroupDetailsMutation,
} from "../../services/RTK/internalChatApi";

export default function GroupManageModal({ open, conversation, onClose }) {
  const [name, setName] = useState(conversation?.name || "");
  const [description, setDescription] = useState(conversation?.description || "");
  const [shareHistory, setShareHistory] = useState(
    Boolean(conversation?.shareHistoryWithNewMembers)
  );
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  const { data: agentsData } = useSearchChatAgentsQuery(search, { skip: !open });
  const [updateGroup, { isLoading: saving }] = useUpdateGroupDetailsMutation();
  const [addMembers, { isLoading: inviting }] = useAddGroupMembersMutation();

  if (!open || !conversation) return null;

  const existingIds = new Set(
    (conversation.participants || [])
      .filter((p) => ["ACCEPTED", "PENDING"].includes(p.status))
      .map((p) => String(p.user?._id || p.userId))
  );

  const candidates = (agentsData?.agents || []).filter(
    (a) => !existingIds.has(String(a._id))
  );

  const toggleId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Group name cannot be empty.");
      return;
    }
    try {
      await updateGroup({
        conversationId: conversation._id,
        name: name.trim(),
        description: description.trim(),
        shareHistoryWithNewMembers: shareHistory,
      }).unwrap();
      toast.success("Group details updated.");
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update group.");
    }
  };

  const handleInviteMembers = async () => {
    if (!selectedIds.length) {
      toast.error("Select at least one agent to invite.");
      return;
    }
    try {
      const res = await addMembers({
        conversationId: conversation._id,
        memberIds: selectedIds,
      }).unwrap();
      toast.success(res?.message || "Invitations sent.");
      setSelectedIds([]);
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to invite members.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Manage group"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
              <Settings2 size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Manage Group</h2>
              <p className="text-xs text-slate-500">Edit details or invite agents.</p>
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

        <form onSubmit={handleSaveSettings} className="mt-4 space-y-3 border-b border-slate-100 pb-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Group Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={shareHistory}
              onChange={(e) => setShareHistory(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Share existing message history with new members
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-900 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Group Info"}
            </button>
          </div>
        </form>

        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <UserPlus size={14} className="text-indigo-600" />
              Invite Additional Agents
            </h3>
            <span className="text-xs text-slate-500">{selectedIds.length} selected</span>
          </div>

          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents to invite..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500"
            />
          </div>

          <div className="max-h-40 space-y-1 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/50 p-2">
            {candidates.length === 0 ? (
              <p className="p-3 text-center text-xs text-slate-500">
                No eligible agents found.
              </p>
            ) : (
              candidates.map((agent) => {
                const selected = selectedIds.includes(agent._id);
                return (
                  <button
                    key={agent._id}
                    type="button"
                    onClick={() => toggleId(agent._id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs ${
                      selected
                        ? "bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200"
                        : "hover:bg-white"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{agent.Name}</p>
                      <p className="truncate text-slate-500">{agent.Email}</p>
                    </div>
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {selected && <Check size={11} />}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              disabled={inviting || selectedIds.length === 0}
              onClick={handleInviteMembers}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {inviting ? "Sending..." : "Send Invitations"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
