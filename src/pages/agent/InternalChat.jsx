import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  MessageSquare,
  Users,
  Ticket,
  Inbox,
  Search,
  Plus,
  Phone,
  Video,
  Send,
  Paperclip,
  Smile,
  Mic,
  Square,
  Check,
  CheckCheck,
  MoreVertical,
  PanelRight,
  ArrowLeft,
  Trash2,
  Pencil,
  Reply,
  X,
  FileText,
  ExternalLink,
  LogOut,
  UserMinus,
  Settings2,
  UserPlus,
  Clock3,
  UserRound,
} from "lucide-react";

import { selectCurrentUser, selectIsImpersonating } from "../../services/authSlice";
import { useInternalComms } from "../../context/InternalCommsContext";
import {
  useSearchChatAgentsQuery,
  useGetMyConversationsQuery,
  useGetConversationDetailsQuery,
  useGetConversationMessagesQuery,
  useGetPendingInvitationsQuery,
  useStartPrivateChatMutation,
  useAcceptChatInvitationMutation,
  useRejectChatInvitationMutation,
  useCancelChatInvitationMutation,
  useSendChatMessageMutation,
  useEditChatMessageMutation,
  useDeleteChatMessageMutation,
  useMarkConversationReadMutation,
  useRemoveGroupMemberMutation,
  useLeaveGroupMutation,
} from "../../services/RTK/internalChatApi";
import CreateGroupModal from "../../components/internalChat/CreateGroupModal";
import GroupManageModal from "../../components/internalChat/GroupManageModal";

const EMPTY_ARRAY = [];

const QUICK_EMOJIS = [
  "👍",
  "🙏",
  "✅",
  "🎉",
  "😊",
  "🔥",
  "⚠️",
  "🔍",
  "💡",
  "🚀",
  "📞",
  "❤️",
];

const SIDEBAR_TABS = [
  { key: "ALL", label: "All", icon: MessageSquare },
  { key: "PRIVATE", label: "Private", icon: UserPlus },
  { key: "GROUP", label: "Groups", icon: Users },
  { key: "DIRECTORY", label: "Directory", icon: UserRound },
  { key: "TICKET_COLLABORATION", label: "Tickets", icon: Ticket },
  { key: "INVITATIONS", label: "Invites", icon: Inbox },
];

function formatTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(name = "A") {
  return String(name)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

function Avatar({ name, src, online, size = "md" }) {
  const sizeCls =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
        ? "h-12 w-12 text-base"
        : "h-10 w-10 text-sm";

  return (
    <div className="relative shrink-0">
      <div
        className={`flex items-center justify-center overflow-hidden rounded-full bg-indigo-600 font-semibold text-white ${sizeCls}`}
      >
        {src ? (
          <img src={src} alt={name} className="h-full w-full object-cover" />
        ) : (
          getInitials(name)
        )}
      </div>
      {typeof online === "boolean" && (
        <span
          title={online ? "Online" : "Offline"}
          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white ${
            online ? "bg-emerald-500" : "bg-slate-300"
          }`}
        />
      )}
    </div>
  );
}

export default function InternalChat() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useSelector(selectCurrentUser);
  const isImpersonating = useSelector(selectIsImpersonating);
  const currentUserId = String(currentUser?._id || "");

  const comms = useInternalComms();
  const getSocket = comms?.getSocket;
  const onlineUserIds = comms?.onlineUserIds || EMPTY_ARRAY;
  const typingByConv = comms?.typingByConv || {};
  const socketConnected = Boolean(comms?.socketConnected);

  const initialTab =
    searchParams.get("tab") === "invitations" ? "INVITATIONS" : "ALL";
  const initialConvId = searchParams.get("conversationId") || "";

  const [sidebarTab, setSidebarTab] = useState(initialTab);
  const [selectedConvId, setSelectedConvId] = useState(initialConvId);
  const [searchQuery, setSearchQuery] = useState("");
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [manageGroupOpen, setManageGroupOpen] = useState(false);

  // Composer state
  const [messageText, setMessageText] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyToMsg, setReplyToMsg] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [openMessageMenuId, setOpenMessageMenuId] = useState(null);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Queries
  const { data: convsData, isLoading: loadingConvs } = useGetMyConversationsQuery();
  const { data: invitesData, isLoading: loadingInvites } = useGetPendingInvitationsQuery();
  const { data: agentsData } = useSearchChatAgentsQuery(searchQuery);

  const { data: convDetailsData } = useGetConversationDetailsQuery(selectedConvId, {
    skip: !selectedConvId || sidebarTab === "INVITATIONS",
  });
  const {
    data: messagesData,
    isLoading: loadingMessages,
    isFetching: fetchingMessages,
  } = useGetConversationMessagesQuery(
    { conversationId: selectedConvId },
    { skip: !selectedConvId || sidebarTab === "INVITATIONS" }
  );

  // Mutations
  const [startPrivateChat, { isLoading: startingPrivateChat }] =
    useStartPrivateChatMutation();
  const [acceptInvite, { isLoading: acceptingInvite }] =
    useAcceptChatInvitationMutation();
  const [rejectInvite, { isLoading: rejectingInvite }] =
    useRejectChatInvitationMutation();
  const [cancelInvite] = useCancelChatInvitationMutation();
  const [sendMessageRest, { isLoading: sendingMsg }] = useSendChatMessageMutation();
  const [editMessage] = useEditChatMessageMutation();
  const [deleteMessage] = useDeleteChatMessageMutation();
  const [markRead] = useMarkConversationReadMutation();
  const [removeMember] = useRemoveGroupMemberMutation();
  const [leaveGroup] = useLeaveGroupMutation();

  const conversations = useMemo(
    () => convsData?.conversations || [],
    [convsData?.conversations]
  );
  const incomingInvites = invitesData?.incoming || [];
  const sentInvites = invitesData?.sent || [];
  const agents = useMemo(() => {
    const raw = agentsData?.agents || [];
    return raw.map((a) => ({
      ...a,
      isOnline: onlineUserIds.includes(String(a._id)) || Boolean(a.isOnline),
    }));
  }, [agentsData?.agents, onlineUserIds]);

  const onlineAgents = useMemo(() => agents.filter((a) => a.isOnline), [agents]);

  const getConversationMeta = (conv) => {
    if (!conv) return { title: "Conversation", avatar: null, online: undefined, peer: null };
    if (conv.conversationType === "PRIVATE") {
      const peerEntry = (conv.participants || []).find(
        (p) => String(p.user?._id || p.userId) !== currentUserId
      );
      const peer = peerEntry?.user || null;
      const peerId = String(peer?._id || peerEntry?.userId || "");
      return {
        title: peer?.Name || "Private Chat",
        subtitle: peer?.Email || "",
        avatar: peer?.Avatar || null,
        online: peerId ? onlineUserIds.includes(peerId) || Boolean(peer?.isOnline) : false,
        peer,
      };
    }
    const acceptedCount = (conv.participants || []).filter(
      (p) => p.status === "ACCEPTED"
    ).length;
    return {
      title:
        conv.name ||
        (conv.conversationType === "TICKET_COLLABORATION"
          ? `Ticket #${conv.relatedTicket?.TicketNumber || ""}`
          : "Group Chat"),
      subtitle: `${acceptedCount} active member${acceptedCount === 1 ? "" : "s"}`,
      avatar: conv.avatar || null,
      online: undefined,
      peer: null,
    };
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (["PRIVATE", "GROUP", "TICKET_COLLABORATION"].includes(sidebarTab)) {
        if (conv.conversationType !== sidebarTab) return false;
      }
      if (!q) return true;
      const meta = getConversationMeta(conv);
      return (
        meta.title.toLowerCase().includes(q) ||
        String(conv.lastMessage?.content || "").toLowerCase().includes(q) ||
        String(conv.relatedTicket?.TicketNumber || "").toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations, sidebarTab, searchQuery, currentUserId, onlineUserIds]);

  const activeConversation =
    convDetailsData?.conversation ||
    conversations.find((c) => String(c._id) === String(selectedConvId)) ||
    null;

  const activeMeta = getConversationMeta(activeConversation);
  const messages = useMemo(
    () => messagesData?.messages || [],
    [messagesData?.messages]
  );
  const sharedFiles = convDetailsData?.sharedFiles || [];

  const sharedLinks = useMemo(() => {
    const links = [];
    const urlRegex = /(https?:\/\/[^\s]+)/gi;
    for (const msg of messages) {
      if (msg.deletedAt) continue;
      const matches = String(msg.content || "").match(urlRegex);
      if (matches) {
        for (const url of matches) {
          links.push({ url, messageId: msg._id, createdAt: msg.createdAt });
        }
      }
    }
    return links;
  }, [messages]);

  const myParticipant = (activeConversation?.participants || []).find(
    (p) => String(p.user?._id || p.userId) === currentUserId
  );
  const isGroupAdmin =
    activeConversation &&
    activeConversation.conversationType !== "PRIVATE" &&
    myParticipant?.role === "admin";

  // Join conversation room whenever conversation or socket connectivity changes
  useEffect(() => {
    if (!selectedConvId || sidebarTab === "INVITATIONS" || !socketConnected) return;
    const socket = getSocket?.();
    socket?.emit("conversation:join", { conversationId: selectedConvId });
  }, [selectedConvId, sidebarTab, socketConnected, getSocket]);

  // Mark messages read cleanly only when opening a conversation or receiving new unread messages
  useEffect(() => {
    if (!selectedConvId || sidebarTab === "INVITATIONS") return;
    const hasUnreadInList = (activeConversation?.unreadCount || 0) > 0;
    const lastMsg = messages[messages.length - 1];
    const lastMsgUnreadFromPeer =
      lastMsg &&
      String(lastMsg.senderId?._id || lastMsg.senderId) !== currentUserId &&
      !(lastMsg.readBy || []).some((r) => String(r.userId) === currentUserId);

    if (hasUnreadInList || lastMsgUnreadFromPeer) {
      markRead(selectedConvId).catch(() => {});
    }
  }, [selectedConvId, sidebarTab, activeConversation?.unreadCount, messages, currentUserId, markRead]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedConvId, messages.length]);

  const selectConversation = (convId) => {
    setSelectedConvId(String(convId));
    if (sidebarTab === "INVITATIONS" || sidebarTab === "DIRECTORY") {
      setSidebarTab("ALL");
    }
    setSearchParams({ conversationId: String(convId) });
    setReplyToMsg(null);
    setEditingMsg(null);
  };

  const handleStartPrivateChat = async (agent) => {
    try {
      const res = await startPrivateChat({
        receiverId: agent._id,
      }).unwrap();
      if (res?.conversation?._id) {
        if (!res.existing) {
          toast.success(`Started conversation with ${agent.Name}.`);
        }
        selectConversation(res.conversation._id);
      }
    } catch (err) {
      toast.error(err?.data?.message || "Unable to start private conversation.");
    }
  };

  const handleAcceptInvite = async (inv) => {
    try {
      const res = await acceptInvite(inv._id).unwrap();
      toast.success("Invitation accepted.");
      if (res?.conversation?._id) {
        selectConversation(res.conversation._id);
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to accept invitation.");
    }
  };

  const handleRejectInvite = async (inv) => {
    try {
      await rejectInvite(inv._id).unwrap();
      toast.success("Invitation declined.");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to decline invitation.");
    }
  };

  const handleCancelInvite = async (inv) => {
    try {
      await cancelInvite(inv._id).unwrap();
      toast.success("Invitation cancelled.");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to cancel invitation.");
    }
  };

  const emitTyping = (text) => {
    setMessageText(text);
    const socket = comms?.getSocket?.();
    if (!socket || !selectedConvId) return;
    socket.emit("chat:typing", { conversationId: selectedConvId });
    window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      socket.emit("chat:stop-typing", { conversationId: selectedConvId });
    }, 1800);
  };

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 5MB limit.`);
        continue;
      }
      if (file.type.includes("svg") || file.type.includes("html")) {
        toast.error(`${file.name} type is restricted.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev.slice(0, 4),
          {
            url: String(reader.result || ""),
            fileName: file.name,
            mimeType: file.type || "application/octet-stream",
            size: file.size,
          },
        ]);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleVoiceRecording = async () => {
    if (recordingVoice && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingVoice(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        for (const t of stream.getTracks()) t.stop();
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        if (blob.size > 5 * 1024 * 1024) {
          toast.error("Voice recording exceeds 5MB limit.");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          setAttachments((prev) => [
            ...prev,
            {
              url: String(reader.result || ""),
              fileName: `voice-note-${Date.now()}.webm`,
              mimeType: "audio/webm",
              size: blob.size,
            },
          ]);
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingVoice(true);
    } catch {
      toast.error("Microphone permission is needed to record voice notes.");
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedConvId) return;

    const trimmed = messageText.trim();
    if (editingMsg) {
      if (!trimmed) return;
      try {
        await editMessage({ messageId: editingMsg._id, content: trimmed }).unwrap();
        setEditingMsg(null);
        setMessageText("");
      } catch (err) {
        toast.error(err?.data?.message || "Failed to edit message.");
      }
      return;
    }

    if (!trimmed && attachments.length === 0) return;

    const clientMessageId = `${currentUserId}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const payload = {
      conversationId: selectedConvId,
      content: trimmed,
      attachments,
      replyTo: replyToMsg?._id || null,
      clientMessageId,
    };

    const socket = comms?.getSocket?.();
    if (socket && socket.connected) {
      socket.emit("chat:stop-typing", { conversationId: selectedConvId });
      socket.emit("chat:send-message", payload, (res) => {
        if (!res?.ok) {
          toast.error(res?.error || "Failed to send message.");
        }
      });
      setMessageText("");
      setAttachments([]);
      setReplyToMsg(null);
      setShowEmojiPicker(false);
    } else {
      try {
        await sendMessageRest(payload).unwrap();
        setMessageText("");
        setAttachments([]);
        setReplyToMsg(null);
        setShowEmojiPicker(false);
      } catch (err) {
        toast.error(err?.data?.message || "Failed to send message.");
      }
    }
  };

  const handleDeleteMsg = async (msgId) => {
    setOpenMessageMenuId(null);
    try {
      await deleteMessage(msgId).unwrap();
      toast.success("Message deleted.");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete message.");
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!selectedConvId) return;
    try {
      await removeMember({ conversationId: selectedConvId, memberId }).unwrap();
      toast.success("Member removed.");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to remove member.");
    }
  };

  const handleLeaveGroup = async () => {
    if (!selectedConvId) return;
    try {
      await leaveGroup(selectedConvId).unwrap();
      toast.success("Left group conversation.");
      setSelectedConvId("");
      setSearchParams({});
    } catch (err) {
      toast.error(err?.data?.message || "Failed to leave group.");
    }
  };

  const activeTypingNames = Object.values(typingByConv[selectedConvId] || {});

  return (
    <div className="flex h-[calc(100vh-195px)] min-h-[540px] w-full min-w-0 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
      {/* ================= LEFT SIDEBAR ================= */}
      <aside
        className={`flex w-full shrink-0 flex-col border-r border-slate-200/80 bg-slate-50/40 lg:w-80 xl:w-[340px] ${
          selectedConvId && sidebarTab !== "INVITATIONS" ? "hidden lg:flex" : "flex"
        }`}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold text-slate-900">Internal Chat</h1>
              <span
                title={socketConnected ? "Real-time connected" : "Connecting..."}
                className={`h-2 w-2 rounded-full ${
                  socketConnected ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {onlineAgents.length} agent{onlineAgents.length === 1 ? "" : "s"} online
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSidebarTab("DIRECTORY")}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <MessageSquare size={13} />
              <span>New Chat</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-brand-900 px-2.5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
            >
              <Plus size={14} />
              <span>New Group</span>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="border-b border-slate-200/70 bg-white px-3 py-2.5">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                sidebarTab === "DIRECTORY"
                  ? "Search agents by Name or Agent ID..."
                  : "Search chats, groups or Agent ID..."
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white"
            />
          </div>

          {/* Filter Tabs */}
          <div className="mt-2.5 flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            {SIDEBAR_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = sidebarTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setSidebarTab(tab.key);
                    if (tab.key === "INVITATIONS") {
                      setSearchParams({ tab: "invitations" });
                    }
                  }}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  <Icon size={12} />
                  <span>{tab.label}</span>
                  {tab.key === "INVITATIONS" && incomingInvites.length > 0 && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 text-[10px] ${
                        active ? "bg-white text-indigo-700" : "bg-rose-600 text-white"
                      }`}
                    >
                      {incomingInvites.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* List Content */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isImpersonating && (
            <div className="mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              Private 1-on-1 chats are disabled while viewing as an agent.
            </div>
          )}

          {sidebarTab === "DIRECTORY" ? (
            agents.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                No registered support agents match your search.
              </p>
            ) : (
              <div className="space-y-1.5">
                <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Registered Agents ({agents.length})
                </p>
                {agents.map((agent) => {
                  const displayAgentId =
                    agent.agentId || `AGT-${String(agent._id).slice(-6).toUpperCase()}`;
                  return (
                    <div
                      key={agent._id}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-white p-2.5 ring-1 ring-slate-200/70"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          name={agent.Name}
                          src={agent.Avatar}
                          online={agent.isOnline}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {agent.Name}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-600">
                              {displayAgentId}
                            </span>
                            <span
                              className={
                                agent.isOnline
                                  ? "font-medium text-emerald-600"
                                  : "text-slate-400"
                              }
                            >
                              {agent.isOnline ? "Online" : "Offline"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={startingPrivateChat || isImpersonating}
                        onClick={() => handleStartPrivateChat(agent)}
                        className="shrink-0 rounded-xl bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        Start Chat
                      </button>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <>
              {/* Quick Agent Directory Matches when user searches */}
              {searchQuery.trim() && agents.length > 0 && (
                <div className="mb-3 space-y-1">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Agent Directory
                  </p>
                  {agents.slice(0, 5).map((agent) => (
                    <div
                      key={agent._id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-2 ring-1 ring-slate-200/60"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar
                          name={agent.Name}
                          src={agent.Avatar}
                          online={agent.isOnline}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {agent.Name}
                          </p>
                          <p className="truncate text-[10px] text-slate-500">
                            {agent.agentId || `AGT-${String(agent._id).slice(-6).toUpperCase()}`} ·{" "}
                            {agent.isOnline ? "Online" : "Offline"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={startingPrivateChat || isImpersonating}
                        onClick={() => handleStartPrivateChat(agent)}
                        className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        Start Chat
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Conversations (split into Private Chats & Group Chats sections in ALL view) */}
              {loadingConvs ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  Loading conversations...
                </p>
              ) : filteredConversations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-6 text-center">
                  <MessageSquare size={24} className="mx-auto text-slate-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-700">
                    No active conversations
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Open Directory to select an Agent and start chatting.
                  </p>
                </div>
              ) : (
                (() => {
                  const renderConvRow = (conv) => {
                    const meta = getConversationMeta(conv);
                    const active =
                      String(conv._id) === String(selectedConvId) &&
                      sidebarTab !== "INVITATIONS";
                    const typingNames = Object.values(typingByConv[conv._id] || {});

                    return (
                      <button
                        key={conv._id}
                        type="button"
                        onClick={() => selectConversation(conv._id)}
                        className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${
                          active
                            ? "bg-indigo-50 ring-1 ring-indigo-200"
                            : "hover:bg-white"
                        }`}
                      >
                        <Avatar
                          name={meta.title}
                          src={meta.avatar}
                          online={meta.online}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {meta.title}
                            </p>
                            <span className="shrink-0 text-[10px] text-slate-400">
                              {formatTime(conv.lastMessage?.createdAt || conv.updatedAt)}
                            </span>
                          </div>

                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <p className="truncate text-[11px] text-slate-500">
                              {typingNames.length > 0 ? (
                                <span className="font-medium text-indigo-600">
                                  {typingNames[0]} is typing...
                                </span>
                              ) : (
                                conv.lastMessage?.content || "No messages yet"
                              )}
                            </p>
                            {conv.unreadCount > 0 && (
                              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
                                {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                              </span>
                            )}
                          </div>

                          {conv.conversationType !== "PRIVATE" && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              {conv.conversationType === "TICKET_COLLABORATION" ? (
                                <>
                                  <Ticket size={10} /> Ticket Discussion
                                </>
                              ) : (
                                <>
                                  <Users size={10} /> Group
                                </>
                              )}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  };

                  if (sidebarTab !== "ALL") {
                    return filteredConversations.map(renderConvRow);
                  }

                  const privateChats = filteredConversations.filter(
                    (c) => c.conversationType === "PRIVATE"
                  );
                  const groupChats = filteredConversations.filter(
                    (c) => c.conversationType !== "PRIVATE"
                  );

                  return (
                    <div className="space-y-3">
                      {privateChats.length > 0 && (
                        <div className="space-y-1">
                          <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Private Chats ({privateChats.length})
                          </p>
                          {privateChats.map(renderConvRow)}
                        </div>
                      )}

                      {groupChats.length > 0 && (
                        <div className="space-y-1">
                          <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Group Chats ({groupChats.length})
                          </p>
                          {groupChats.map(renderConvRow)}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </>
          )}
        </div>
      </aside>

      {/* ================= CENTER SECTION ================= */}
      <main
        className={`flex min-w-0 flex-1 flex-col bg-slate-50/30 ${
          !selectedConvId && sidebarTab !== "INVITATIONS" ? "hidden lg:flex" : "flex"
        }`}
      >
        {sidebarTab === "INVITATIONS" ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Invitation Management
                </h2>
                <p className="text-xs text-slate-500">
                  Accept or decline private chats, group invites, and ticket collaboration requests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSidebarTab("ALL");
                  setSearchParams({});
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 lg:hidden"
              >
                Back to Chats
              </button>
            </div>

            {loadingInvites ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Loading invitations...
              </p>
            ) : (
              <div className="mt-5 space-y-6">
                {/* Incoming Pending */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Incoming Pending Invitations ({incomingInvites.length})
                  </h3>

                  {incomingInvites.length === 0 ? (
                    <div className="mt-2 rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                      No pending invitations right now.
                    </div>
                  ) : (
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {incomingInvites.map((inv) => (
                        <div
                          key={inv._id}
                          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <Avatar
                                name={inv.senderId?.Name}
                                src={inv.senderId?.Avatar}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {inv.senderId?.Name || "Support Agent"}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {formatDateTime(inv.createdAt)}
                                </p>
                              </div>
                            </div>

                            <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                              {inv.invitationType.replace(/_/g, " ")}
                            </span>
                          </div>

                          {inv.conversationId?.name && (
                            <p className="mt-2.5 text-xs font-semibold text-slate-800">
                              Group: {inv.conversationId.name}
                            </p>
                          )}

                          {inv.relatedTicket && (
                            <p className="mt-1 inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              <Ticket size={12} />#{inv.relatedTicket.TicketNumber} ·{" "}
                              {inv.relatedTicket.Subject}
                            </p>
                          )}

                          {inv.message && (
                            <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                              "{inv.message}"
                            </p>
                          )}

                          <div className="mt-4 flex gap-2">
                            <button
                              type="button"
                              disabled={acceptingInvite}
                              onClick={() => handleAcceptInvite(inv)}
                              className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={rejectingInvite}
                              onClick={() => handleRejectInvite(inv)}
                              className="flex-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Sent Invitations */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Sent Invitations ({sentInvites.length})
                  </h3>

                  {sentInvites.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-400">
                      No invitations sent recently.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {sentInvites.map((inv) => (
                        <div
                          key={inv._id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar
                              name={inv.receiverId?.Name}
                              src={inv.receiverId?.Avatar}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">
                                To: {inv.receiverId?.Name}{" "}
                                <span className="font-normal text-slate-500">
                                  ({inv.invitationType.replace(/_/g, " ")})
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {formatDateTime(inv.createdAt)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                inv.status === "ACCEPTED"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : inv.status === "REJECTED"
                                    ? "bg-rose-100 text-rose-700"
                                    : inv.status === "CANCELLED"
                                      ? "bg-slate-100 text-slate-600"
                                      : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {inv.status}
                            </span>

                            {inv.status === "PENDING" && (
                              <button
                                type="button"
                                onClick={() => handleCancelInvite(inv)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        ) : !activeConversation ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-50 text-indigo-600">
              <MessageSquare size={28} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Select a conversation
            </h2>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              Choose an accepted private chat, group channel, or ticket collaboration
              from the left sidebar — or invite an agent to connect in real time.
            </p>
          </div>
        ) : (
          <>
            {/* Active Conversation Header */}
            <header className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedConvId("");
                    setSearchParams({});
                  }}
                  aria-label="Back to conversation list"
                  className="rounded-xl p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
                >
                  <ArrowLeft size={18} />
                </button>

                <Avatar
                  name={activeMeta.title}
                  src={activeMeta.avatar}
                  online={activeMeta.online}
                />

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-semibold text-slate-900">
                      {activeMeta.title}
                    </h2>
                    {activeConversation.relatedTicket && (
                      <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 sm:inline">
                        #{activeConversation.relatedTicket.TicketNumber}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-slate-500">
                    {activeTypingNames.length > 0 ? (
                      <span className="font-medium text-indigo-600">
                        {activeTypingNames.join(", ")} typing...
                      </span>
                    ) : activeConversation.conversationType === "PRIVATE" ? (
                      activeMeta.online ? (
                        "Online"
                      ) : (
                        "Offline"
                      )
                    ) : (
                      activeMeta.subtitle
                    )}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={comms?.callBusy}
                  onClick={() =>
                    comms?.startCall({
                      conversationId: activeConversation._id,
                      conversationName: activeMeta.title,
                      callType: "AUDIO",
                      isGroupCall: activeConversation.conversationType !== "PRIVATE",
                    })
                  }
                  title="Start audio call"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                >
                  <Phone size={16} />
                </button>

                <button
                  type="button"
                  disabled={comms?.callBusy}
                  onClick={() =>
                    comms?.startCall({
                      conversationId: activeConversation._id,
                      conversationName: activeMeta.title,
                      callType: "VIDEO",
                      isGroupCall: activeConversation.conversationType !== "PRIVATE",
                    })
                  }
                  title={
                    activeConversation.conversationType === "PRIVATE"
                      ? "Start video call"
                      : "Start group video call"
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                >
                  <Video size={16} />
                  <span className="hidden sm:inline">
                    {activeConversation.conversationType === "PRIVATE"
                      ? "Video"
                      : "Group Call"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowRightPanel((p) => !p)}
                  title="Toggle conversation details"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                    showRightPanel
                      ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <PanelRight size={16} />
                </button>
              </div>
            </header>

            {/* Message History */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {loadingMessages ? (
                <p className="py-10 text-center text-xs text-slate-500">
                  Loading messages...
                </p>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No messages yet. Say hello to start the conversation!
                </div>
              ) : (
                messages.map((msg) => {
                  if (msg.messageType === "SYSTEM") {
                    return (
                      <div key={msg._id} className="flex justify-center">
                        <span className="rounded-full bg-slate-200/70 px-3 py-1 text-[11px] font-medium text-slate-600">
                          {msg.content}
                        </span>
                      </div>
                    );
                  }

                  const senderId = String(msg.senderId?._id || msg.senderId);
                  const isMine = senderId === currentUserId;
                  const readCount = (msg.readBy || []).filter(
                    (r) => String(r.userId) !== senderId
                  ).length;
                  const deliveredCount = (msg.deliveredTo || []).filter(
                    (d) => String(d.userId) !== senderId
                  ).length;

                  return (
                    <div
                      key={msg._id}
                      className={`group flex items-end gap-2 ${
                        isMine ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isMine && (
                        <Avatar
                          name={msg.senderId?.Name}
                          src={msg.senderId?.Avatar}
                          size="sm"
                        />
                      )}

                      <div className="relative max-w-[82%] sm:max-w-[70%]">
                        {!isMine && activeConversation.conversationType !== "PRIVATE" && (
                          <p className="mb-0.5 ml-1 text-[10px] font-semibold text-slate-500">
                            {msg.senderId?.Name || "Agent"}
                          </p>
                        )}

                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-sm shadow-xs ${
                            msg.deletedAt
                              ? "border border-slate-200 bg-slate-100 italic text-slate-400"
                              : isMine
                                ? "bg-brand-900 text-white"
                                : "border border-slate-200/80 bg-white text-slate-800"
                          }`}
                        >
                          {msg.replyTo && !msg.deletedAt && (
                            <div
                              className={`mb-2 rounded-xl border-l-2 px-2.5 py-1 text-[11px] ${
                                isMine
                                  ? "border-white/50 bg-white/10 text-white/80"
                                  : "border-indigo-400 bg-slate-50 text-slate-600"
                              }`}
                            >
                              <p className="font-semibold">
                                {msg.replyTo.senderId?.Name || "Agent"}
                              </p>
                              <p className="truncate">{msg.replyTo.content}</p>
                            </div>
                          )}

                          {msg.content && (
                            <p className="whitespace-pre-wrap break-words leading-relaxed">
                              {msg.content}
                            </p>
                          )}

                          {!msg.deletedAt &&
                            Array.isArray(msg.attachments) &&
                            msg.attachments.length > 0 && (
                              <div className="mt-2 space-y-2">
                                {msg.attachments.map((att, idx) =>
                                  att.mimeType?.startsWith("image/") ? (
                                    <a
                                      key={idx}
                                      href={att.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="block overflow-hidden rounded-xl"
                                    >
                                      <img
                                        src={att.url}
                                        alt={att.fileName}
                                        className="max-h-56 w-auto rounded-xl object-cover"
                                      />
                                    </a>
                                  ) : att.mimeType?.startsWith("audio/") ? (
                                    <audio
                                      key={idx}
                                      controls
                                      src={att.url}
                                      className="h-9 max-w-full"
                                    />
                                  ) : (
                                    <a
                                      key={idx}
                                      href={att.url}
                                      download={att.fileName}
                                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium ${
                                        isMine
                                          ? "bg-white/15 text-white hover:bg-white/25"
                                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                      }`}
                                    >
                                      <FileText size={14} />
                                      <span className="truncate">{att.fileName}</span>
                                    </a>
                                  )
                                )}
                              </div>
                            )}

                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                              isMine ? "text-white/70" : "text-slate-400"
                            }`}
                          >
                            {msg.editedAt && !msg.deletedAt && <span>edited ·</span>}
                            <span>{formatTime(msg.createdAt)}</span>
                            {isMine && !msg.deletedAt && (
                              readCount > 0 ? (
                                <CheckCheck size={12} className="text-sky-300" />
                              ) : deliveredCount > 0 ? (
                                <CheckCheck size={12} />
                              ) : (
                                <Check size={12} />
                              )
                            )}
                          </div>
                        </div>

                        {/* Message actions menu */}
                        {!msg.deletedAt && (
                          <div
                            className={`absolute top-1 ${
                              isMine ? "-left-8" : "-right-8"
                            } opacity-0 transition group-hover:opacity-100`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMessageMenuId((prev) =>
                                  prev === msg._id ? null : msg._id
                                )
                              }
                              className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                            >
                              <MoreVertical size={14} />
                            </button>

                            {openMessageMenuId === msg._id && (
                              <div
                                className={`absolute top-7 z-20 w-32 rounded-xl border border-slate-200 bg-white p-1 text-xs shadow-lg ${
                                  isMine ? "right-0" : "left-0"
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplyToMsg(msg);
                                    setOpenMessageMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
                                >
                                  <Reply size={12} /> Reply
                                </button>
                                {isMine && msg.messageType === "TEXT" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMsg(msg);
                                      setMessageText(msg.content);
                                      setOpenMessageMenuId(null);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
                                  >
                                    <Pencil size={12} /> Edit
                                  </button>
                                )}
                                {(isMine || isGroupAdmin) && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMsg(msg._id)}
                                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 size={12} /> Delete
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {fetchingMessages && !loadingMessages && (
                <p className="text-center text-[10px] text-slate-400">Syncing...</p>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSendMessage}
              className="relative border-t border-slate-200/80 bg-white p-3"
            >
              {(replyToMsg || editingMsg) && (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-1.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-indigo-700">
                      {editingMsg
                        ? "Editing message"
                        : `Replying to ${replyToMsg.senderId?.Name || "Agent"}`}
                    </p>
                    <p className="truncate text-slate-600">
                      {(editingMsg || replyToMsg).content}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyToMsg(null);
                      setEditingMsg(null);
                      if (editingMsg) setMessageText("");
                    }}
                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-200"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {attachments.map((att, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                    >
                      <FileText size={13} className="text-indigo-600" />
                      <span className="max-w-36 truncate">{att.fileName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {showEmojiPicker && (
                <div className="absolute bottom-full left-3 z-20 mb-2 flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setMessageText((t) => `${t}${emoji}`)}
                      className="rounded-lg p-1.5 text-lg hover:bg-slate-100"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((p) => !p)}
                  title="Emoji picker"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <Smile size={18} />
                </button>

                <label
                  title="Attach file"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <Paperclip size={18} />
                  <input
                    type="file"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={toggleVoiceRecording}
                  title={recordingVoice ? "Stop recording" : "Record voice note"}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                    recordingVoice
                      ? "animate-pulse bg-rose-600 text-white"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  }`}
                >
                  {recordingVoice ? <Square size={15} /> : <Mic size={18} />}
                </button>

                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => emitTyping(e.target.value)}
                  placeholder="Write a message..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white"
                />

                <button
                  type="submit"
                  disabled={sendingMsg || (!messageText.trim() && attachments.length === 0)}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-brand-900 px-4 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                >
                  <Send size={15} />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>
            </form>
          </>
        )}
      </main>

      {/* ================= RIGHT SIDEBAR (INFO / MEMBERS / TICKET / FILES) ================= */}
      {activeConversation && sidebarTab !== "INVITATIONS" && showRightPanel && (
        <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-l border-slate-200/80 bg-white p-4 xl:flex">
          <div className="flex flex-col items-center border-b border-slate-100 pb-4 text-center">
            <Avatar
              name={activeMeta.title}
              src={activeMeta.avatar}
              online={activeMeta.online}
              size="lg"
            />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {activeMeta.title}
            </h3>
            {activeConversation.description && (
              <p className="mt-1 text-xs text-slate-500">
                {activeConversation.description}
              </p>
            )}
            {activeMeta.peer && (
              <>
                <p className="mt-1 text-xs text-slate-500">{activeMeta.peer.Email}</p>
                <span className="mt-1.5 rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                  {activeMeta.peer.agentId ||
                    `AGT-${String(activeMeta.peer._id).slice(-6).toUpperCase()}`}
                </span>
              </>
            )}
          </div>

          {/* Related Ticket Details */}
          {activeConversation.relatedTicket && (
            <div className="mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-amber-900">
                <Ticket size={14} /> Related Ticket
              </p>
              <p className="mt-1.5 font-semibold text-slate-900">
                #{activeConversation.relatedTicket.TicketNumber}
              </p>
              <p className="mt-0.5 text-slate-600">
                {activeConversation.relatedTicket.Subject}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                  {activeConversation.relatedTicket.Priority}
                </span>
                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                  {String(activeConversation.relatedTicket.Status || "").replace(/_/g, " ")}
                </span>
              </div>
              <Link
                to={`/agent/tickets/${activeConversation.relatedTicket._id}`}
                className="mt-2.5 inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
              >
                Open Ticket <ExternalLink size={12} />
              </Link>
            </div>
          )}

          {/* Group Members & Controls */}
          {activeConversation.conversationType !== "PRIVATE" && (
            <div className="mt-4 border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Members ({(activeConversation.participants || []).length})
                </h4>
                {isGroupAdmin && (
                  <button
                    type="button"
                    onClick={() => setManageGroupOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Settings2 size={12} /> Manage
                  </button>
                )}
              </div>

              <ul className="mt-2.5 space-y-2">
                {(activeConversation.participants || [])
                  .filter((p) => ["ACCEPTED", "PENDING"].includes(p.status))
                  .map((p) => {
                    const pid = String(p.user?._id || p.userId);
                    const isSelf = pid === currentUserId;
                    const isCreator =
                      pid === String(activeConversation.createdBy?._id || activeConversation.createdBy);
                    return (
                      <li
                        key={pid}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar
                            name={p.user?.Name || "Agent"}
                            src={p.user?.Avatar}
                            online={onlineUserIds.includes(pid)}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-800">
                              {p.user?.Name || "Agent"} {isSelf ? "(You)" : ""}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {p.role === "admin" ? "Group Admin" : "Member"} ·{" "}
                              {p.status}
                            </p>
                          </div>
                        </div>

                        {isGroupAdmin && !isSelf && !isCreator && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(pid)}
                            title="Remove member"
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <UserMinus size={13} />
                          </button>
                        )}
                      </li>
                    );
                  })}
              </ul>

              <button
                type="button"
                onClick={handleLeaveGroup}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <LogOut size={13} />
                Leave Group
              </button>
            </div>
          )}

          {/* Shared Files & Links */}
          <div className="mt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Shared Files & Links
            </h4>

            {sharedFiles.length === 0 && sharedLinks.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">Nothing shared yet.</p>
            ) : (
              <div className="mt-2 space-y-2">
                {sharedFiles.map((file, idx) => (
                  <a
                    key={`file-${idx}`}
                    href={file.url}
                    download={file.fileName}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-2 text-xs text-slate-700 hover:bg-slate-100"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText size={13} className="shrink-0 text-indigo-600" />
                      <span className="truncate">{file.fileName}</span>
                    </span>
                    <Clock3 size={11} className="shrink-0 text-slate-400" />
                  </a>
                ))}

                {sharedLinks.map((lnk, idx) => (
                  <a
                    key={`lnk-${idx}`}
                    href={lnk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-2 text-xs text-indigo-700 hover:bg-slate-100"
                  >
                    <ExternalLink size={12} className="shrink-0" />
                    <span className="truncate">{lnk.url}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}

      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        onCreated={(conv) => {
          if (conv?._id) selectConversation(conv._id);
        }}
      />

      <GroupManageModal
        key={activeConversation?._id || "manage"}
        open={manageGroupOpen}
        conversation={activeConversation}
        onClose={() => setManageGroupOpen(false)}
      />
    </div>
  );
}
