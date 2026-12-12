import { useState } from "react";
import { Users, X, Search, Check, ImagePlus } from "lucide-react";
import toast from "react-hot-toast";
import {
  useCreateGroupConversationMutation,
  useSearchChatAgentsQuery,
} from "../../services/RTK/internalChatApi";

export default function CreateGroupModal({ open, onClose, onCreated }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [shareHistory, setShareHistory] = useState(false);
  const [requireInviteAcceptance, setRequireInviteAcceptance] = useState(false);
  const [invitationMessage, setInvitationMessage] = useState("");

  const { data: agentsData, isLoading } = useSearchChatAgentsQuery(search, {
    skip: !open,
  });
  const [createGroup, { isLoading: creating }] =
    useCreateGroupConversationMutation();

  if (!open) return null;

  const agents = agentsData?.agents || [];

  const toggleAgent = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAvatarUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.type.includes("svg")) {
      toast.error("Please select a PNG, JPG, GIF, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Group image must be under 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatar(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a group name.");
      return;
    }

    try {
      const res = await createGroup({
        name: name.trim(),
        description: description.trim(),
        avatar,
        memberIds: selectedIds,
        directAdd: !requireInviteAcceptance,
        shareHistoryWithNewMembers: shareHistory,
        invitationMessage: invitationMessage.trim(),
      }).unwrap();

      toast.success(
        `Group "${name.trim()}" created${
          selectedIds.length
            ? requireInviteAcceptance
              ? ` and ${selectedIds.length} invitation(s) sent`
              : ` with ${selectedIds.length} member(s)`
            : ""
        }.`
      );
      setName("");
      setDescription("");
      setAvatar(null);
      setSelectedIds([]);
      setShareHistory(false);
      setRequireInviteAcceptance(false);
      setInvitationMessage("");
      onCreated?.(res.conversation);
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to create group.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create group chat"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
              <Users size={19} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Create Group Chat</h2>
              <p className="text-xs text-slate-500">
                Invited agents join after accepting their invitation.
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex items-center gap-4">
            <label className="group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-500 transition hover:border-indigo-400 hover:text-indigo-700">
              {avatar ? (
                <img src={avatar} alt="Group avatar" className="h-full w-full object-cover" />
              ) : (
                <ImagePlus size={20} />
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>

            <div className="min-w-0 flex-1">
              <label className="block text-xs font-semibold text-slate-700">
                Group Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Billing Escalations Team"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Purpose of this group channel..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Invite Support Agents ({selectedIds.length} selected)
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
                placeholder="Search agents by name, email or Agent ID..."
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
                  const initials = String(agent.Name || "A")
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join("")
                    .toUpperCase();
                  return (
                    <button
                      key={agent._id}
                      type="button"
                      onClick={() => toggleAgent(agent._id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                        selected
                          ? "bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200"
                          : "hover:bg-white"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                          {agent.Avatar ? (
                            <img
                              src={agent.Avatar}
                              alt={agent.Name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            initials
                          )}
                          <span
                            className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                              agent.isOnline ? "bg-emerald-500" : "bg-slate-300"
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-semibold text-slate-900">
                              {agent.Name}
                            </p>
                            <span className="shrink-0 rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                              {agent.agentId || `AGT-${String(agent._id).slice(-6).toUpperCase()}`}
                            </span>
                          </div>
                          <p className="truncate text-slate-500">{agent.Email}</p>
                        </div>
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

          <label className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={requireInviteAcceptance}
              onChange={(e) => setRequireInviteAcceptance(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              Require invited members to accept an invitation before joining
              (unchecked adds selected agents as group members immediately).
            </span>
          </label>

          {requireInviteAcceptance && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Invitation Note (optional)
              </label>
              <input
                type="text"
                value={invitationMessage}
                onChange={(e) => setInvitationMessage(e.target.value)}
                placeholder="Note shown to invited agents..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          )}

          <label className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={shareHistory}
              onChange={(e) => setShareHistory(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              Allow newly added/accepted members to read prior group message history
              (disabled by default for privacy).
            </span>
          </label>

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
              disabled={creating}
              className="rounded-xl bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {creating ? "Creating..." : "Create Group"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
