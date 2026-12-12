import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  ShieldAlert,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
  PhoneIncoming,
  Users,
  Ticket,
} from "lucide-react";
import {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} from "../../services/RTK/impersonationApi";

const TYPE_ICONS = {
  IMPERSONATION_REQUEST_RECEIVED: { icon: ShieldAlert, tone: "bg-amber-100 text-amber-700" },
  IMPERSONATION_REQUEST_ACCEPTED: { icon: CheckCircle2, tone: "bg-emerald-100 text-emerald-700" },
  IMPERSONATION_REQUEST_REJECTED: { icon: XCircle, tone: "bg-rose-100 text-rose-700" },
  IMPERSONATION_SESSION_STARTED: { icon: ShieldAlert, tone: "bg-sky-100 text-sky-700" },
  IMPERSONATION_SESSION_REVOKED: { icon: XCircle, tone: "bg-red-100 text-red-700" },
  IMPERSONATION_SESSION_EXPIRED: { icon: Clock, tone: "bg-neutral-200 text-neutral-700" },
  IMPERSONATION_SESSION_ENDED: { icon: CheckCircle2, tone: "bg-neutral-100 text-neutral-700" },
  IMPERSONATION_REQUEST_CANCELLED: { icon: XCircle, tone: "bg-neutral-100 text-neutral-600" },
  CHAT_INVITATION_RECEIVED: { icon: MessageSquare, tone: "bg-indigo-100 text-indigo-700" },
  CHAT_INVITATION_ACCEPTED: { icon: CheckCircle2, tone: "bg-emerald-100 text-emerald-700" },
  CHAT_INVITATION_REJECTED: { icon: XCircle, tone: "bg-rose-100 text-rose-700" },
  GROUP_INVITATION_RECEIVED: { icon: Users, tone: "bg-indigo-100 text-indigo-700" },
  TICKET_COLLAB_REQUEST: { icon: Ticket, tone: "bg-amber-100 text-amber-700" },
  GROUP_MEMBER_ADDED: { icon: Users, tone: "bg-sky-100 text-sky-700" },
  GROUP_MEMBER_REMOVED: { icon: XCircle, tone: "bg-rose-100 text-rose-700" },
  GROUP_MEMBER_LEFT: { icon: Users, tone: "bg-neutral-100 text-neutral-700" },
  CALL_INCOMING: { icon: PhoneIncoming, tone: "bg-emerald-100 text-emerald-700" },
  CALL_MISSED: { icon: PhoneIncoming, tone: "bg-rose-100 text-rose-700" },
  TICKET_TRANSFERRED: { icon: Ticket, tone: "bg-indigo-100 text-indigo-700" },
  TICKET_RECEIVED: { icon: Ticket, tone: "bg-emerald-100 text-emerald-700" },
  TICKET_ESCALATED_TO_ADMIN: { icon: ShieldAlert, tone: "bg-rose-100 text-rose-700" },
  TICKET_ADMIN_REASSIGNED: { icon: Ticket, tone: "bg-amber-100 text-amber-800" },
  TICKET_RETURNED_TO_AGENT: { icon: Ticket, tone: "bg-purple-100 text-purple-700" },
};

function timeAgo(value) {
  if (!value) return "";
  const diff = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function NotificationBell({ role = "admin", buttonClassName = "" }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const { data } = useGetNotificationsQuery(undefined, {
    pollingInterval: 5000,
    skipPollingIfUnfocused: true,
  });

  const [markRead] = useMarkNotificationReadMutation();
  const [markAllRead, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const handleItemClick = async (item) => {
    if (!item.IsRead) {
      markRead(item._id).catch(() => {});
    }
    setOpen(false);
    if (role === "supportAgent" || role === "supportagent") {
      const chatTypes = new Set([
        "CHAT_INVITATION_RECEIVED",
        "CHAT_INVITATION_ACCEPTED",
        "CHAT_INVITATION_REJECTED",
        "GROUP_INVITATION_RECEIVED",
        "TICKET_COLLAB_REQUEST",
        "GROUP_MEMBER_ADDED",
        "GROUP_MEMBER_REMOVED",
        "GROUP_MEMBER_LEFT",
        "CALL_INCOMING",
        "CALL_MISSED",
      ]);
      if (chatTypes.has(item.Type)) {
        const tab = item.Type.includes("INVITATION") || item.Type === "TICKET_COLLAB_REQUEST"
          ? "?tab=invitations"
          : "";
        navigate(`/agent/internal-chat${tab}`);
      } else if (item.Metadata?.ticketId) {
        navigate(`/agent/tickets/${item.Metadata.ticketId}`);
      } else {
        navigate("/agent/dashboard");
      }
    } else if (role === "admin") {
      if (item.Metadata?.ticketId) {
        navigate(`/admin/tickets/${item.Metadata.ticketId}`);
      } else {
        navigate("/admin/impersonation-history");
      }
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={
          buttonClassName ||
          "relative flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-xs transition hover:bg-surface-muted"
        }
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-80 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl sm:w-96">
            <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-neutral-900">Notifications</p>
                <p className="text-[11px] text-neutral-500">
                  {unreadCount} unread
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={() => markAllRead()}
                  className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-600/10"
                >
                  <CheckCheck size={13} />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 divide-y divide-neutral-100 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500">
                  No notifications yet.
                </div>
              ) : (
                notifications.map((item) => {
                  const cfg = TYPE_ICONS[item.Type] || {
                    icon: Bell,
                    tone: "bg-neutral-100 text-neutral-700",
                  };
                  const Icon = cfg.icon;
                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => handleItemClick(item)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-surface-muted ${
                        item.IsRead ? "opacity-75" : "bg-brand-50/30"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${cfg.tone}`}
                      >
                        <Icon size={15} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-neutral-900">
                            {item.Title}
                          </p>
                          <span className="shrink-0 text-[10px] text-neutral-400">
                            {timeAgo(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-neutral-600">
                          {item.Message}
                        </p>
                      </div>
                      {!item.IsRead && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
