import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  MessageSquare,
  Search,
  ShieldCheck,
  Lock,
  Ticket,
  FileText,
  History,
  RefreshCw,
  ExternalLink,
  Clock3,
} from "lucide-react";
import {
  useGetAdminMonitoredGroupsQuery,
  useGetAdminMonitoredGroupDetailsQuery,
  useGetAdminMonitoredGroupMessagesQuery,
  useSearchAdminMonitoredMessagesQuery,
  useGetAdminGroupActivityLogsQuery,
} from "../../services/RTK/internalChatApi";

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminInternalComms() {
  const [mainTab, setMainTab] = useState("groups"); // groups | search | logs
  const [groupTypeFilter, setGroupTypeFilter] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [detailTab, setDetailTab] = useState("messages"); // messages | participants | files | activity
  const [inGroupQuery, setInGroupQuery] = useState("");
  const [globalMsgQuery, setGlobalMsgQuery] = useState("");

  const {
    data: groupsData,
    isLoading: loadingGroups,
    isFetching: fetchingGroups,
    refetch: refetchGroups,
  } = useGetAdminMonitoredGroupsQuery({
    q: groupSearch,
    type: groupTypeFilter,
  });

  const { data: groupDetailsData, isLoading: loadingDetails } =
    useGetAdminMonitoredGroupDetailsQuery(selectedGroupId, {
      skip: !selectedGroupId,
    });

  const { data: groupMsgsData, isLoading: loadingMsgs } =
    useGetAdminMonitoredGroupMessagesQuery(
      { conversationId: selectedGroupId, q: inGroupQuery },
      { skip: !selectedGroupId }
    );

  const { data: globalSearchData, isLoading: searchingGlobal } =
    useSearchAdminMonitoredMessagesQuery(globalMsgQuery, {
      skip: mainTab !== "search" || !globalMsgQuery.trim(),
    });

  const { data: logsData, isLoading: loadingLogs } =
    useGetAdminGroupActivityLogsQuery(
      mainTab === "logs"
        ? {}
        : { conversationId: selectedGroupId },
      {
        skip: mainTab !== "logs" && !(selectedGroupId && detailTab === "activity"),
      }
    );

  const groups = groupsData?.groups || [];
  const selectedGroup = groupDetailsData?.group || null;
  const sharedFiles = groupDetailsData?.sharedFiles || [];
  const messages = groupMsgsData?.messages || [];
  const searchResults = globalSearchData?.results || [];
  const activityLogs = logsData?.logs || [];

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-emerald-200">
            <ShieldCheck size={14} />
            <span>Read-Only Group Oversight</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Internal Communication Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor Agent group chats, ticket collaboration channels, and immutable group activity logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetchGroups()}
          disabled={fetchingGroups}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:opacity-60"
        >
          <RefreshCw size={15} className={fetchingGroups ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {/* Strict Privacy Guard Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
        <Lock size={16} className="mt-0.5 shrink-0 text-emerald-700" />
        <p>
          <strong>Strict Private Chat Protection Active:</strong> Private 1-on-1 Agent
          conversations and private attachments are confidential and excluded from Admin
          monitoring and search results. Admin group monitoring is logged in the audit trail.
        </p>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "groups", label: "All Group & Collaboration Chats", icon: Users },
          { key: "search", label: "Search Group Messages", icon: Search },
          { key: "logs", label: "Group Activity & Audit Logs", icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mainTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMainTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-brand-700 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {mainTab === "groups" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Group List */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs xl:col-span-5">
            <div className="space-y-3 border-b border-slate-100 pb-3">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  placeholder="Search groups by name or description..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { val: "", label: "All Groups" },
                  { val: "GROUP", label: "Group Chats" },
                  { val: "TICKET_COLLABORATION", label: "Ticket Discussions" },
                ].map((opt) => (
                  <button
                    key={opt.val || "all"}
                    type="button"
                    onClick={() => setGroupTypeFilter(opt.val)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      groupTypeFilter === opt.val
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {loadingGroups ? (
                <p className="py-10 text-center text-xs text-slate-500">
                  Loading monitored groups...
                </p>
              ) : groups.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-500">
                  No group conversations found.
                </p>
              ) : (
                groups.map((grp) => {
                  const active = String(grp._id) === String(selectedGroupId);
                  return (
                    <button
                      key={grp._id}
                      type="button"
                      onClick={() => {
                        setSelectedGroupId(grp._id);
                        setDetailTab("messages");
                      }}
                      className={`w-full rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? "border-emerald-400 bg-emerald-50/70"
                          : "border-slate-200/80 bg-white hover:border-emerald-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {grp.name || "Untitled Group"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Created by {grp.createdBy?.Name || "Agent"} ·{" "}
                            {formatDateTime(grp.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            grp.conversationType === "TICKET_COLLABORATION"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {grp.conversationType === "TICKET_COLLABORATION"
                            ? "Ticket"
                            : "Group"}
                        </span>
                      </div>

                      {grp.description && (
                        <p className="mt-1.5 line-clamp-1 text-xs text-slate-600">
                          {grp.description}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          {grp.acceptedCount} active · {grp.pendingCount} pending
                        </span>
                        <span className="font-semibold text-slate-700">
                          {grp.messageCount} messages
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Group Inspector */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs xl:col-span-7">
            {!selectedGroupId ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
                <MessageSquare size={32} className="text-emerald-600" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  Select a Group Conversation
                </h2>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Inspect full historical messages, active/pending participants, shared files,
                  and group activity logs in read-only monitoring mode.
                </p>
              </div>
            ) : loadingDetails || !selectedGroup ? (
              <p className="py-12 text-center text-xs text-slate-500">
                Loading group details...
              </p>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">
                        {selectedGroup.name}
                      </h2>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        Read-Only
                      </span>
                    </div>
                    {selectedGroup.description && (
                      <p className="mt-1 text-xs text-slate-600">
                        {selectedGroup.description}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      Created by {selectedGroup.createdBy?.Name || "Agent"} on{" "}
                      {formatDateTime(selectedGroup.createdAt)}
                    </p>
                  </div>

                  {selectedGroup.relatedTicket && (
                    <Link
                      to="/admin/tickets"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <Ticket size={13} />
                      <span>#{selectedGroup.relatedTicket.TicketNumber}</span>
                      <ExternalLink size={12} />
                    </Link>
                  )}
                </div>

                {/* Sub-tabs */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: "messages", label: `Messages (${messages.length})` },
                    {
                      key: "participants",
                      label: `Participants (${(selectedGroup.participants || []).length})`,
                    },
                    { key: "files", label: `Files (${sharedFiles.length})` },
                    { key: "activity", label: "Group Activity" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setDetailTab(tab.key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        detailTab === tab.key
                          ? "bg-brand-700 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {detailTab === "messages" && (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search
                        size={14}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="search"
                        value={inGroupQuery}
                        onChange={(e) => setInGroupQuery(e.target.value)}
                        placeholder="Filter messages inside this group..."
                        className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div className="max-h-[420px] space-y-2.5 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/60 p-3">
                      {loadingMsgs ? (
                        <p className="py-8 text-center text-xs text-slate-500">
                          Loading messages...
                        </p>
                      ) : messages.length === 0 ? (
                        <p className="py-8 text-center text-xs text-slate-400">
                          No messages in this group.
                        </p>
                      ) : (
                        messages.map((msg) => (
                          <div
                            key={msg._id}
                            className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {msg.senderId?.Name || "Agent"}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {formatDateTime(msg.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-slate-700">
                              {msg.content}
                            </p>
                            {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {msg.attachments.map((att, idx) => (
                                  <a
                                    key={idx}
                                    href={att.url}
                                    download={att.fileName}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                                  >
                                    <FileText size={12} /> {att.fileName}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {detailTab === "participants" && (
                  <div className="space-y-2">
                    {(selectedGroup.participants || []).map((p, idx) => (
                      <div
                        key={p.userId?._id || idx}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {p.userId?.Name || "Agent"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {p.userId?.Email} · Joined{" "}
                            {p.joinedAt ? formatDateTime(p.joinedAt) : "Not yet"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                            {p.role}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              p.status === "ACCEPTED"
                                ? "bg-emerald-100 text-emerald-700"
                                : p.status === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {detailTab === "files" && (
                  <div className="space-y-2">
                    {sharedFiles.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-400">
                        No attachments in this group.
                      </p>
                    ) : (
                      sharedFiles.map((file, idx) => (
                        <a
                          key={idx}
                          href={file.url}
                          download={file.fileName}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <FileText size={14} className="text-emerald-700" />
                            {file.fileName}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {file.senderName} · {formatDateTime(file.sharedAt)}
                          </span>
                        </a>
                      ))
                    )}
                  </div>
                )}

                {detailTab === "activity" && (
                  <div className="max-h-[400px] space-y-2 overflow-y-auto">
                    {loadingLogs ? (
                      <p className="py-8 text-center text-xs text-slate-500">
                        Loading activity...
                      </p>
                    ) : activityLogs.length === 0 ? (
                      <p className="py-8 text-center text-xs text-slate-400">
                        No activity logged yet.
                      </p>
                    ) : (
                      activityLogs.map((log) => (
                        <div
                          key={log._id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-800">
                              {log.ActionType.replace(/_/g, " ")}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Actor: {log.ActorName} ({log.ActorRole})
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {formatDateTime(log.CreatedAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {mainTab === "search" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="relative max-w-xl">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={globalMsgQuery}
              onChange={(e) => setGlobalMsgQuery(e.target.value)}
              placeholder="Search messages across all Group and Ticket Collaboration chats..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div className="mt-4 space-y-2.5">
            {!globalMsgQuery.trim() ? (
              <p className="py-10 text-center text-xs text-slate-400">
                Enter a keyword to search monitored group messages (private 1-on-1 chats are never searched).
              </p>
            ) : searchingGlobal ? (
              <p className="py-10 text-center text-xs text-slate-500">Searching...</p>
            ) : searchResults.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No matching group messages found.
              </p>
            ) : (
              searchResults.map((msg) => (
                <div
                  key={msg._id}
                  className="rounded-2xl border border-slate-200/80 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-emerald-800">
                      {msg.conversationId?.name || "Group"} · {msg.senderId?.Name || "Agent"}
                    </span>
                    <span className="text-slate-400">{formatDateTime(msg.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{msg.content}</p>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {mainTab === "logs" && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Immutable Group & Monitoring Audit Logs
          </h2>
          <div className="mt-4 space-y-2">
            {loadingLogs ? (
              <p className="py-10 text-center text-xs text-slate-500">Loading logs...</p>
            ) : activityLogs.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">No logs recorded yet.</p>
            ) : (
              activityLogs.map((log) => (
                <div
                  key={log._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/70 px-4 py-2.5 text-xs"
                >
                  <div>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      {log.ActionType}
                    </span>
                    <span className="ml-2 font-semibold text-slate-800">
                      {log.ActorName}
                    </span>
                    <span className="ml-1 text-slate-500">({log.ActorRole})</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock3 size={12} />
                    {formatDateTime(log.CreatedAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
