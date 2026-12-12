import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Ticket,
  Inbox,
  UserRound,
  Settings,
  LogOut,
  Menu,
  X,
  Headset,
  ChevronDown,
  ChevronLeft,
  CircleHelp,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquare,
  Camera,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import FloatingDock from "../components/common/FloatingDock";
import NotificationBell from "../components/impersonation/NotificationBell";
import { InternalCommsProvider } from "../context/InternalCommsContext";
import {
  useGetMyConversationsQuery,
  useGetPendingInvitationsQuery,
} from "../services/RTK/internalChatApi";
import useSidebarCollapse from "../hooks/useSidebarCollapse";
import {
  logoutSuccess,
  selectCurrentUser,
  selectIsImpersonating,
} from "../services/authSlice";
import { useLogoutMutation } from "../services/RTK/authApi";
import { resetUserApiCaches } from "../utils/sessionCleanup";
import { useTheme } from "../theme/ThemeProvider";
import { connectSocket } from "../socket/socket";
import { ticketTransferApi } from "../services/RTK/ticketTransferApi";
import { agentApi } from "../services/RTK/agentApi";
import { attendanceApi } from "../services/RTK/attendanceApi";
import { impersonationApi } from "../services/RTK/impersonationApi";

/* ------------------------------------------------------------------ */
/* Navigation config                                                   */
/* ------------------------------------------------------------------ */
const NAV = [
  {
    type: "link",
    name: "Overview Dashboard",
    short: "Dashboard",
    path: "/agent/dashboard",
    icon: LayoutDashboard,
  },
  {
    type: "link",
    name: "Internal Chat",
    short: "Chat",
    path: "/agent/internal-chat",
    icon: MessageSquare,
  },
  {
    type: "link",
    name: "Attendance",
    short: "Attendance",
    path: "/agent/attendance",
    icon: Camera,
  },
  {
    type: "group",
    id: "tickets",
    name: "Tickets",
    icon: Ticket,
    children: [
      { name: "Assigned Tickets", short: "Assigned", path: "/agent/my-tickets", icon: UserRound },
      {
        name: "Unassigned Tickets",
        short: "Unassigned",
        path: "/agent/unassignTicket",
        icon: Inbox,
      },
    ],
  },
  {
    type: "group",
    id: "account",
    name: "Account",
    icon: UserRound,
    children: [
      // path add karo jab page ready ho jaye
      { name: "My Profile", short: "Profile", icon: UserRound , path: "/agent/profile",},
      { name: "Settings", short: "Settings", icon: Settings, soon: true },
    ],
  },
];

const pillBase =
  "flex w-full items-center gap-3 rounded-2xl px-4 text-[13px] font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40";
const pillIdle =
  "bg-white/70 text-neutral-800 border border-white/80 hover:bg-white";
const pillActive = "bg-brand-900 text-white border border-brand-900";

const SoonBadge = ({ dark }) => (
  <span
    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
      dark ? "bg-white/15 text-white" : "bg-black/5 text-neutral-500"
    }`}
  >
    Soon
  </span>
);

const AgentLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { collapsed, expand, toggle } = useSidebarCollapse("agent");
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [logoutApi] = useLogoutMutation();
  const currentUser = useSelector(selectCurrentUser);
  const isImpersonating = useSelector(selectIsImpersonating);

  useEffect(() => {
    if (!currentUser?._id) return undefined;
    const socket = connectSocket();
    const onTicketSync = () => {
      dispatch(
        ticketTransferApi.util.invalidateTags([
          "AgentBuckets",
          "TicketHistory",
          "EligibleAgents",
        ])
      );
      dispatch(agentApi.util.invalidateTags(["AgentTickets", "AgentUnassignedTickets"]));
      dispatch(impersonationApi.util.invalidateTags(["Notifications"]));
    };
    const onAvailabilitySync = () => {
      dispatch(attendanceApi.util.invalidateTags(["MyAttendance"]));
      dispatch(ticketTransferApi.util.invalidateTags(["EligibleAgents"]));
    };
    socket.on("agent:availability-changed", onAvailabilitySync);
    socket.on("ticket:ownership-changed", onTicketSync);
    socket.on("ticket:transferred", onTicketSync);
    socket.on("ticket:escalated", onTicketSync);
    return () => {
      socket.off("agent:availability-changed", onAvailabilitySync);
      socket.off("ticket:ownership-changed", onTicketSync);
      socket.off("ticket:transferred", onTicketSync);
      socket.off("ticket:escalated", onTicketSync);
    };
  }, [currentUser?._id, dispatch]);
  const { layoutConfig = {} } = useTheme();
  const isTopNav = layoutConfig.sidebarPosition === "top";
  const isRightSidebar = !isTopNav && layoutConfig.sidebarPosition === "right";
  const agentWidthCls =
    layoutConfig.sidebarWidth === "narrow"
      ? "w-[224px]"
      : layoutConfig.sidebarWidth === "wide"
      ? "w-[292px]"
      : "w-[252px] xl:w-[272px]";
  const agentMarginCls = isTopNav || collapsed
    ? isRightSidebar
      ? "md:mr-0"
      : "md:ml-0"
    : isRightSidebar
    ? layoutConfig.sidebarWidth === "narrow"
      ? "md:mr-[224px]"
      : layoutConfig.sidebarWidth === "wide"
      ? "md:mr-[292px]"
      : "md:mr-[252px] xl:mr-[272px]"
    : layoutConfig.sidebarWidth === "narrow"
    ? "md:ml-[224px]"
    : layoutConfig.sidebarWidth === "wide"
    ? "md:ml-[292px]"
    : "md:ml-[252px] xl:ml-[272px]";
  const agentContentWidthCls =
    layoutConfig.contentWidth === "standard"
      ? "max-w-[1440px]"
      : layoutConfig.contentWidth === "full"
      ? "max-w-full"
      : "max-w-[1600px]";
  const path = location.pathname;

  const { data: chatConvsData } = useGetMyConversationsQuery(undefined, {
    skip: !currentUser?._id,
  });
  const { data: chatInvitesData } = useGetPendingInvitationsQuery(undefined, {
    skip: !currentUser?._id,
  });

  const unreadChatCount =
    (chatConvsData?.conversations || []).reduce(
      (sum, conv) => sum + (Number(conv.unreadCount) || 0),
      0
    ) + (chatInvitesData?.incoming?.length || 0);

  const agentName = currentUser?.Name || currentUser?.name || "Support Agent";
  const agentInitials = agentName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  // Jis group ke andar active page ho, wo by default open rahe
  const activeGroupId = NAV.find(
    (n) => n.type === "group" && n.children.some((c) => c.path === path)
  )?.id;
  const [openGroups, setOpenGroups] = useState(() => ({
    [activeGroupId || "tickets"]: true,
  }));

  const toggleGroup = (id) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const allItems = NAV.flatMap((n) => (n.type === "group" ? n.children : [n]));
  const activePage =
    allItems.find((i) => i.path === path)?.name ||
    (path.startsWith("/agent/tickets/") ? "Ticket Details" : "Agent Workspace");

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      // Proceed with local cleanup even if backend request fails.
    }
    dispatch(logoutSuccess());
    resetUserApiCaches(dispatch);
    navigate("/auth?mode=login", { replace: true });
  };

  // Same items as the sidebar, flattened for the floating dock.
  const dockItems = allItems.map((item) => ({
    ...item,
    disabled: !item.path,
    hint: item.soon ? "Coming soon" : undefined,
  }));

  /* ---------------------------- nav pieces --------------------------- */
  const renderChild = (child) => {
    const Icon = child.icon;
    const connector =
      "relative pl-5 before:absolute before:left-0 before:top-1/2 before:h-px before:w-5 before:bg-black/15";

    // Page ready nahi hai -> disabled pill
    if (!child.path) {
      return (
        <div key={child.name} className={connector}>
          <div
            className={`${pillBase} ${pillIdle} h-11 cursor-not-allowed opacity-60`}
            aria-disabled="true"
          >
            <Icon size={16} strokeWidth={1.8} />
            <span className="flex-1 truncate">{child.name}</span>
            {child.soon && <SoonBadge />}
          </div>
        </div>
      );
    }

    return (
      <div key={child.name} className={connector}>
        <NavLink
          to={child.path}
          end
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `${pillBase} h-11 ${isActive ? pillActive : pillIdle}`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={16} strokeWidth={1.8} />
              <span className="flex-1 truncate">{child.name}</span>
              {child.soon && <SoonBadge dark={isActive} />}
            </>
          )}
        </NavLink>
      </div>
    );
  };

  const renderItem = (item) => {
    const Icon = item.icon;

    if (item.type === "link") {
      const showChatBadge =
        item.path === "/agent/internal-chat" && unreadChatCount > 0;
      return (
        <NavLink
          key={item.name}
          to={item.path}
          end
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            `${pillBase} h-12 ${isActive ? pillActive : pillIdle}`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={17} strokeWidth={1.8} />
              <span className="flex-1">{item.name}</span>
              {showChatBadge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-white text-brand-900"
                      : "bg-indigo-600 text-white"
                  }`}
                >
                  {unreadChatCount > 99 ? "99+" : unreadChatCount}
                </span>
              )}
            </>
          )}
        </NavLink>
      );
    }

    const open = !!openGroups[item.id];
    return (
      <div key={item.id}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => toggleGroup(item.id)}
          className={`${pillBase} h-12 ${open ? pillActive : pillIdle}`}
        >
          <Icon size={17} strokeWidth={1.8} />
          <span className="flex-1 text-left">{item.name}</span>
          <ChevronDown
            size={16}
            className={`transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        {open && (
          <div className="ml-6 mt-2 space-y-2 border-l border-black/15 py-1">
            {item.children.map(renderChild)}
          </div>
        )}
      </div>
    );
  };

  /* ------------------------------ render ----------------------------- */
  return (
    <InternalCommsProvider>
      <div
        className={`min-h-screen overflow-x-clip bg-app text-neutral-900 ${
          isImpersonating
            ? "pt-[86px] sm:pt-14 ring-2 ring-inset ring-amber-400/70"
            : ""
        }`}
        style={{ fontFamily: "'Outfit', 'Inter', system-ui, sans-serif" }}
      >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');`}</style>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`crm-sidebar fixed bottom-0 ${isRightSidebar ? "right-0 border-l" : "left-0 border-r"} z-50 flex ${agentWidthCls} flex-col border-white/70
          ${isTopNav ? "md:hidden" : ""}
          ${isImpersonating ? "top-[86px] sm:top-14" : "top-0"}
          backdrop-blur-xl
          transition-[transform,opacity,visibility] duration-300 ease-in-out
          ${sidebarOpen ? "translate-x-0" : isRightSidebar ? "translate-x-full" : "-translate-x-full"}
          ${
            collapsed
              ? isRightSidebar
                ? "md:translate-x-full md:opacity-0 md:invisible"
                : "md:-translate-x-full md:opacity-0 md:invisible"
              : "md:translate-x-0"
          }`}
      >
        {/* Brand */}
        <div className="flex h-[72px] shrink-0 items-center justify-between px-5 xl:h-[84px]">
          <button
            type="button"
            onClick={() => {
              navigate("/agent/dashboard");
              setSidebarOpen(false);
            }}
            className="flex items-center gap-3 rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-900 text-white">
              <Headset size={21} strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-[19px] font-semibold italic leading-none tracking-tight">
                BitMax
              </h1>
              <p className="mt-1 text-[11px] text-neutral-500">
                Support workspace
              </p>
            </div>
          </button>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="rounded-full bg-white/80 p-2 text-neutral-600 hover:bg-white md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2.5 overflow-y-auto px-4 pb-4 pt-1">
          {NAV.map(renderItem)}
        </nav>

        {/* Bottom */}
        <div className="px-4 pb-4">
          <div className="mb-2.5 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 p-2.5">
            <div className="relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-900 text-sm font-semibold text-white">
                {agentInitials || "A"}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">{agentName}</p>
              <p className="text-[11px] text-neutral-500">
                {isImpersonating ? "Admin Viewing Mode" : "Support Agent"}
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              Active
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className={`${pillBase} ${pillIdle} h-12 hover:!bg-red-50 hover:!text-red-600`}
          >
            <LogOut size={17} strokeWidth={1.8} />
            Sign out
          </button>

          <p className="mt-3 text-center text-[10px] text-neutral-400">
            BitMax Support Portal · v1.0
          </p>
        </div>
      </aside>

      {/* Main */}
      <div
        className={`flex min-h-screen min-w-0 flex-col transition-[margin] duration-300 ease-in-out ${agentMarginCls}`}
      >
        {/* Top bar */}
        <header className={`crm-header ${layoutConfig.headerPosition === "static" ? "relative" : "sticky top-0"} z-30 flex min-h-[72px] items-center justify-between gap-3 px-4 py-2 backdrop-blur-md sm:px-6 lg:px-8`}>
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
              className="rounded-full border border-white/80 bg-white/80 p-2.5 text-neutral-800 hover:bg-white md:hidden"
            >
              <Menu size={19} />
            </button>

            <button
              type="button"
              onClick={toggle}
              aria-label={collapsed ? "Restore sidebar" : "Collapse sidebar"}
              title={collapsed ? "Restore sidebar" : "Collapse sidebar"}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/70 text-neutral-700 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40 md:flex"
            >
              {collapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>

            <button
              type="button"
              aria-label="Go back"
              onClick={() => navigate(-1)}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/70 text-neutral-700 hover:bg-white sm:flex"
            >
              <ChevronLeft size={18} />
            </button>

            <h2 className="hidden truncate text-[22px] font-medium tracking-tight lg:block">
              {activePage}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Breadcrumb pills */}
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-2 text-[13px] xl:flex"
            >
             
              <span className="flex items-center gap-2 rounded-full bg-brand-900 px-4 py-2 font-medium text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                {activePage}
              </span>
            </nav>

            {!isImpersonating && (
              <NotificationBell
                role="supportAgent"
                buttonClassName="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/70 text-neutral-700 hover:bg-white"
              />
            )}

            <div className="flex items-center gap-2 rounded-full border border-white/80 bg-white/70 p-1 pr-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-900 text-sm font-semibold text-white">
                {agentInitials || "A"}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-none">{agentName}</p>
                <p className="mt-1 text-[10px] leading-none text-neutral-500">
                  {isImpersonating ? "Impersonation Active" : "Support Agent"}
                </p>
              </div>
            </div>
          </div>
        </header>

        {isTopNav && (
          <nav className="hidden md:flex flex-wrap items-center gap-1.5 border-b border-line/60 px-6 py-2 crm-header">
            {allItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? "bg-brand-900 text-white shadow-sm"
                        : "text-neutral-600 hover:bg-black/5"
                    }`
                  }
                >
                  <Icon size={14} />
                  <span>{item.short || item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        )}

        {/* Page content */}
        <main className="min-w-0 flex-1 px-3 pb-4 sm:px-5 lg:px-8">
          <div className={`mx-auto min-h-[calc(100vh-170px)] w-full ${agentContentWidthCls} rounded-[32px] border border-white/80 bg-white/50 p-3.5 shadow-[0_8px_40px_rgba(120,110,160,0.08)] backdrop-blur-sm sm:p-5 lg:p-6`}>
            <Outlet />
          </div>
        </main>

        {/* Keeps page content clear of the floating dock (always on mobile) */}
        <div
          aria-hidden="true"
          className={`transition-[height] duration-300 ease-in-out ${
            collapsed ? "h-24" : "h-24 md:h-0"
          }`}
        />

        {/* Footer */}
        <footer className="flex flex-col gap-2 px-6 py-4 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>© {new Date().getFullYear()} BitMax Support Portal</p>
          <div className="flex items-center gap-2">
            <CircleHelp size={14} />
            <span>Agent Workspace</span>
          </div>
        </footer>
      </div>

      <FloatingDock
        visible={collapsed}
        items={dockItems}
        actions={[
          {
            key: "logout",
            name: "Sign out",
            icon: LogOut,
            tone: "danger",
            onClick: handleLogout,
          },
        ]}
        onRestore={expand}
      />
      </div>
    </InternalCommsProvider>
  );
};

export default AgentLayout;