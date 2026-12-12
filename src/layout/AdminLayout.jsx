import { useEffect, useState } from "react";
import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  LayoutDashboard,
  Ticket,
  Inbox,
  Users,
  Headset,
  UserRound,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ShieldCheck,
  LifeBuoy,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  Palette,
  LayoutTemplate,
  History,
  MessageSquare,
  Camera,
  BarChart3,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import FloatingDock from "../components/common/FloatingDock";
import NotificationBell from "../components/impersonation/NotificationBell";
import useSidebarCollapse from "../hooks/useSidebarCollapse";
import { useLogoutMutation } from "../services/RTK/authApi";
import { logoutSuccess, selectCurrentUser } from "../services/authSlice";
import { resetUserApiCaches } from "../utils/sessionCleanup";
import { connectSocket, disconnectSocket } from "../socket/socket";
import { attendanceApi } from "../services/RTK/attendanceApi";
import { adminApi } from "../services/RTK/adminApi";
import { ticketTransferApi } from "../services/RTK/ticketTransferApi";
import { ticketApi } from "../services/RTK/ticketApi";
import { impersonationApi } from "../services/RTK/impersonationApi";
import { useTheme } from "../theme/ThemeProvider";

const navGroups = [
  {
    title: "Overview",
    items: [
      {
        name: "Dashboard",
        short: "Dashboard",
        path: "/admin/dashboard",
        icon: LayoutDashboard,
      },
      {
        name: "Reports & Analytics",
        short: "Reports",
        path: "/admin/reports",
        icon: BarChart3,
      },
    ],
  },
  {
    title: "Support Operations",
    items: [
      {
        name: "All Tickets",
        short: "Tickets",
        path: "/admin/tickets",
        icon: Ticket,
      },
      {
        name: "Unassigned Tickets",
        short: "Unassigned",
        path: "/admin/unassigned",
        icon: Inbox,
      },
    ],
  },
  {
    title: "Management",
    items: [
      {
        name: "User Management",
        short: "Users",
        path: "/admin/users",
        icon: Users,
      },
      {
        name: "Agent Management",
        short: "Agents",
        path: "/admin/agents",
        icon: Headset,
      },
      {
        name: "Theme Settings",
        short: "Theme",
        path: "/admin/theme",
        icon: Palette,
      },
      {
        name: "Dashboard Design Management",
        short: "Design Studio",
        path: "/admin/dashboard-design",
        icon: LayoutTemplate,
      },
      {
        name: "Impersonation Logs",
        short: "Audit Logs",
        path: "/admin/impersonation-history",
        icon: History,
      },
      {
        name: "Internal Communication",
        short: "Group Comms",
        path: "/admin/internal-communication",
        icon: MessageSquare,
      },
      {
        name: "Attendance Monitor",
        short: "Attendance",
        path: "/admin/attendance",
        icon: Camera,
      },
    
    ],
  },
];

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const { collapsed, expand, toggle } = useSidebarCollapse("admin");
  const { layoutConfig = {}, componentConfig = {} } = useTheme();
  const isTopNav = layoutConfig.sidebarPosition === "top";
  const isRightSidebar = !isTopNav && layoutConfig.sidebarPosition === "right";
  const sidebarWidthCls =
    layoutConfig.sidebarWidth === "narrow"
      ? "w-[224px]"
      : layoutConfig.sidebarWidth === "wide"
      ? "w-[292px]"
      : "w-[250px] xl:w-[264px]";
  const contentMarginCls = isTopNav || collapsed
    ? isRightSidebar
      ? "md:mr-0 md:pr-3"
      : "md:ml-0 md:pl-3"
    : isRightSidebar
    ? layoutConfig.sidebarWidth === "narrow"
      ? "md:mr-[240px] md:pr-1"
      : layoutConfig.sidebarWidth === "wide"
      ? "md:mr-[308px] md:pr-1"
      : "md:mr-[268px] xl:mr-[288px] md:pr-1"
    : layoutConfig.sidebarWidth === "narrow"
    ? "md:ml-[240px] md:pl-1"
    : layoutConfig.sidebarWidth === "wide"
    ? "md:ml-[308px] md:pl-1"
    : "md:ml-[268px] xl:ml-[288px] md:pl-1";
  const mainWidthCls =
    layoutConfig.contentWidth === "standard"
      ? "max-w-[1440px]"
      : layoutConfig.contentWidth === "full"
      ? "max-w-full"
      : "max-w-[1800px]";

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const [logoutApi] = useLogoutMutation();

  useEffect(() => {
    if (!currentUser?._id) return undefined;
    const socket = connectSocket();
    const onAttendanceSync = () => {
      dispatch(
        attendanceApi.util.invalidateTags([
          "AdminAttendanceOverview",
          "AdminAttendanceHistory",
        ])
      );
      dispatch(adminApi.util.invalidateTags(["AgentList"]));
    };
    const onTicketSync = () => {
      dispatch(ticketTransferApi.util.invalidateTags(["AdminEscalations", "TicketHistory"]));
      dispatch(adminApi.util.invalidateTags(["AdminTickets", "AdminDashboard"]));
      dispatch(ticketApi.util.invalidateTags(["Tickets"]));
      dispatch(impersonationApi.util.invalidateTags(["Notifications"]));
    };
    socket.on("agent:availability-changed", onAttendanceSync);
    socket.on("attendance:updated", onAttendanceSync);
    socket.on("ticket:ownership-changed", onTicketSync);
    socket.on("ticket:transferred", onTicketSync);
    socket.on("ticket:escalated", onTicketSync);
    return () => {
      socket.off("agent:availability-changed", onAttendanceSync);
      socket.off("attendance:updated", onAttendanceSync);
      socket.off("ticket:ownership-changed", onTicketSync);
      socket.off("ticket:transferred", onTicketSync);
      socket.off("ticket:escalated", onTicketSync);
    };
  }, [currentUser?._id, dispatch]);

  const adminName = currentUser?.Name || currentUser?.name || "Administrator";
  const adminEmail = currentUser?.Email || currentUser?.email || "Admin account";
  const adminInitials = adminName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const allItems = navGroups.flatMap((group) => group.items);

  const activeItem = allItems.find(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`)
  );

  const pageTitle = location.pathname === "/admin/profile"
    ? "My Profile"
    : activeItem?.name || "Admin Panel";

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      // Clear local session state even if network request fails.
    }
    dispatch(logoutSuccess());
    disconnectSocket();
    resetUserApiCaches(dispatch);
    navigate("/auth?mode=login", { replace: true });
  };

  return (
    <>
    <div className="min-h-screen overflow-x-clip bg-app text-neutral-800">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-40 bg-brand-950/50 backdrop-blur-[2px] md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`crm-sidebar fixed bottom-3 ${isRightSidebar ? "right-3" : "left-3"} top-3 z-50 flex ${sidebarWidthCls} flex-col
          rounded-[28px] text-neutral-500 shadow-xl shadow-black/5
          transition-[transform,opacity,visibility] duration-300 ease-in-out
          ${isTopNav ? "md:hidden" : ""}
          ${
            sidebarOpen
              ? "translate-x-0"
              : isRightSidebar
              ? "translate-x-[120%]"
              : "-translate-x-[120%]"
          }
          ${
            collapsed
              ? isRightSidebar
                ? "md:translate-x-[120%] md:opacity-0 md:invisible"
                : "md:-translate-x-[120%] md:opacity-0 md:invisible"
              : "md:translate-x-0"
          }`}
      >
        {/* Brand */}
        <div className="flex h-[72px] shrink-0 items-center justify-between px-5 xl:h-[80px] xl:px-6">
          <button
            type="button"
            onClick={() => navigate("/admin/dashboard")}
            className="flex items-center gap-3 rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-brand-600 text-brand-600">
              <LifeBuoy size={20} strokeWidth={2.4} />
            </div>

            <div>
              <h1 className="text-xl font-semibold tracking-tight text-brand-900">
                BitMax
              </h1>
              <p className="-mt-0.5 text-[11px] font-medium text-neutral-400">
                Support center
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-neutral-400 hover:bg-black/5 hover:text-neutral-700 md:hidden"
          >
            <X size={19} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto pb-3 pt-2 xl:space-y-6">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-6 text-xs font-medium text-neutral-400">
                {group.title}
              </p>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3.5 px-6 py-3 text-[14px] transition-colors duration-200 focus:outline-none focus-visible:bg-brand-600/10 ${
                          isActive
                            ? "font-semibold text-brand-900"
                            : "font-medium text-neutral-500 hover:text-brand-900"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-1/2 h-9 w-1.5 -translate-y-1/2 rounded-r-full bg-brand-600" />
                          )}

                          <Icon
                            size={20}
                            strokeWidth={isActive ? 2.2 : 1.7}
                            className={
                              isActive
                                ? "text-brand-600"
                                : "text-neutral-400 transition-colors group-hover:text-brand-600"
                            }
                          />

                          <span className="flex-1">{item.name}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Admin card */}
        <div className="px-3">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-950 p-4 text-white">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-2 -top-2 h-16 w-16 rounded-full border border-white/10" />

            <div className="relative flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-400 text-sm font-bold text-brand-950">
                {adminInitials || "A"}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {adminName}
                </p>
                <p className="mt-0.5 truncate text-xs text-white/60">
                  {adminEmail}
                </p>
              </div>
            </div>

            <div className="relative mt-4 flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-400" />
              </span>

              <span className="text-[11px] font-medium text-white/90">
                Administrator Access
              </span>

              <ShieldCheck
                size={14}
                className="ml-auto text-brand-400"
              />
            </div>
          </div>
        </div>

        {/* Sidebar footer */}
        <div className="px-3 pb-4 pt-3">
          <p className="text-center text-[10px] text-neutral-400">
            BitMax Support Portal · Admin
          </p>
        </div>
      </aside>

      {/* Main section */}
      <div
        className={`min-h-screen min-w-0 p-2.5 sm:p-3 transition-[margin,padding] duration-300 ease-in-out ${contentMarginCls}`}
      >
        {/* Top navbar */}
        <header className={`crm-header ${layoutConfig.headerPosition === "static" ? "relative" : "sticky top-3"} z-30 rounded-[28px] backdrop-blur-xl`}>
          <div className="flex min-h-[70px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-900 shadow-sm transition hover:bg-brand-600/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 md:hidden"
              >
                <Menu size={20} />
              </button>

              {!isTopNav && layoutConfig.collapsibleSidebar !== false && (
              <button
                type="button"
                onClick={toggle}
                aria-label={collapsed ? "Restore sidebar" : "Collapse sidebar"}
                title={collapsed ? "Restore sidebar" : "Collapse sidebar"}
                className="hidden h-11 w-11 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm transition hover:bg-brand-600/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 md:flex"
              >
                {collapsed ? (
                  <PanelLeftOpen size={18} />
                ) : (
                  <PanelLeftClose size={18} />
                )}
              </button>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-neutral-400">
                  <span>Admin</span>
                  <ChevronRight size={13} />
                  <span className="truncate font-medium text-brand-600">
                    {pageTitle}
                  </span>
                </div>

                <h2 className="mt-0.5 truncate text-lg font-semibold tracking-tight text-brand-900 sm:text-xl">
                  {pageTitle}
                </h2>
              </div>
            </div>

            {/* Right actions */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {componentConfig.showNotifications !== false && <NotificationBell role="admin" />}

              <div className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-brand-600 to-brand-900 px-3.5 py-2 lg:flex">
                <span className="h-2 w-2 rounded-full bg-brand-400" />
                <span className="text-xs font-semibold text-white">
                  Admin Panel
                </span>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((open) => !open)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2.5 rounded-full bg-white p-1.5 pr-3 shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50 sm:pr-4"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-xs font-bold text-white sm:h-10 sm:w-10 sm:text-sm">
                    {adminInitials || "A"}
                  </div>

                  <div className="hidden max-w-[140px] text-left sm:block">
                    <p className="truncate text-sm font-semibold text-brand-900">
                      {adminName}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Manage account
                    </p>
                  </div>

                  <ChevronDown
                    size={16}
                    className={`text-neutral-500 transition-transform ${
                      accountMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {accountMenuOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close account menu"
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setAccountMenuOpen(false)}
                    />

                    <div
                      role="menu"
                      className="absolute right-0 top-[calc(100%+12px)] z-50 w-56 overflow-hidden rounded-2xl border border-neutral-100 bg-white p-2 shadow-xl shadow-black/10"
                    >
                      <div className="border-b border-neutral-100 px-3 py-2.5">
                        <p className="truncate text-sm font-semibold text-brand-900">
                          {adminName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-neutral-400">
                          {adminEmail}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          navigate("/admin/profile");
                        }}
                        className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-neutral-600 transition hover:bg-brand-600/10 hover:text-brand-900"
                      >
                        <UserRound size={17} />
                        <span>Profile</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          handleLogout();
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                      >
                        <LogOut size={17} />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {isTopNav && (
            <nav className="hidden md:flex flex-wrap items-center gap-1.5 border-t border-line/60 px-6 py-2.5">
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
                          ? "bg-brand-700 text-white shadow-sm"
                          : "text-neutral-600 hover:bg-black/5 hover:text-brand-900"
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
        </header>

        {/* Page content */}
        <main className={`mx-auto mt-3 w-full min-w-0 ${mainWidthCls} rounded-[28px] bg-surface-muted p-3.5 sm:p-5 lg:p-7`}>
          <Outlet />
        </main>

        {/* Keeps page content clear of the floating dock (always on mobile) */}
        <div
          aria-hidden="true"
          className={`transition-[height] duration-300 ease-in-out ${
            collapsed ? "h-24" : "h-24 md:h-0"
          }`}
        />
      </div>

      <FloatingDock
        visible={collapsed}
        items={allItems}
        onRestore={expand}
      />
    </div>

    </>
  );
};

export default AdminLayout;