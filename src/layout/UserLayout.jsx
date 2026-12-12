import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard,
  Ticket,
  UserRound,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { logoutSuccess, selectCurrentUser } from "../services/authSlice";
import { useLogoutMutation } from "../services/RTK/authApi";
import { resetUserApiCaches } from "../utils/sessionCleanup";
import { disconnectSocket } from "../socket/socket";
import AIChatWidget from "../aiChatBot/AIChatWidget";
import FloatingDock from "../components/common/FloatingDock";
import useSidebarCollapse from "../hooks/useSidebarCollapse";
import { useTheme } from "../theme/ThemeProvider";

const navItems = [
  { name: "Dashboard", path: "/user/dashboard", icon: LayoutDashboard },
  { name: "My Tickets", short: "Tickets", path: "/user/my-tickets", icon: Ticket },
  { name: "My Profile", short: "Profile", path: "/user/profile", icon: UserRound },
];

/* BitMax logo mark (inline SVG). Colors follow the active role theme. */
const LogoMark = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ul-logo-g" x1="6" y1="4" x2="42" y2="44">
        <stop offset="0" style={{ stopColor: "var(--brand-400)" }} />
        <stop offset="0.5" style={{ stopColor: "var(--brand-600)" }} />
        <stop offset="1" style={{ stopColor: "var(--brand-900)" }} />
      </linearGradient>
    </defs>
    <path
      d="M24 3 42 13.5v21L24 45 6 34.5v-21L24 3Z"
      fill="url(#ul-logo-g)"
      fillOpacity="0.12"
      stroke="url(#ul-logo-g)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M18 14v20m0-20h6.5a5 5 0 0 1 0 10H18m0 0h7.5a5 5 0 0 1 0 10H18"
      stroke="url(#ul-logo-g)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";

const UserLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { collapsed, expand, toggle } = useSidebarCollapse("user");
  const { layoutConfig = {} } = useTheme();
  const isTopNav = layoutConfig.sidebarPosition === "top";
  const isRightSidebar = !isTopNav && layoutConfig.sidebarPosition === "right";
  const userWidthCls =
    layoutConfig.sidebarWidth === "narrow"
      ? "w-[224px]"
      : layoutConfig.sidebarWidth === "wide"
      ? "w-[292px]"
      : "w-[252px] xl:w-[270px]";
  const userMarginCls = isTopNav || collapsed
    ? isRightSidebar
      ? "md:mr-0"
      : "md:ml-0"
    : isRightSidebar
    ? layoutConfig.sidebarWidth === "narrow"
      ? "md:mr-[224px]"
      : layoutConfig.sidebarWidth === "wide"
      ? "md:mr-[292px]"
      : "md:mr-[252px] xl:mr-[270px]"
    : layoutConfig.sidebarWidth === "narrow"
    ? "md:ml-[224px]"
    : layoutConfig.sidebarWidth === "wide"
    ? "md:ml-[292px]"
    : "md:ml-[252px] xl:ml-[270px]";
  const userContentWidthCls =
    layoutConfig.contentWidth === "standard"
      ? "max-w-[1440px]"
      : layoutConfig.contentWidth === "full"
      ? "max-w-full"
      : "max-w-[1600px]";

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const user = useSelector(selectCurrentUser);
  const [logout] = useLogoutMutation();

  const userName = user?.name || user?.Name || user?.fullName || "Customer";
  const userEmail = user?.email || user?.Email || "";
  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const currentPage =
    navItems.find(
      (item) =>
        location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`)
    )?.name || "Customer Portal";

  /* close drawer with Escape */
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e) => e.key === "Escape" && setSidebarOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout().unwrap();
    } catch (error) {
      console.error("Logout API failed:", error);
    } finally {
      dispatch(logoutSuccess());
      disconnectSocket();
      resetUserApiCaches(dispatch);
      setLoggingOut(false);
      navigate("/auth?mode=login", { replace: true });
    }
  };

  return (
    <>
      <div className="min-h-screen overflow-x-clip bg-slate-50 text-slate-800">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm md:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`crm-sidebar fixed inset-y-0 ${isRightSidebar ? "right-0 border-l" : "left-0 border-r"} z-50 flex ${userWidthCls} flex-col border-slate-200 shadow-xl shadow-slate-900/5 transition-[transform,opacity,visibility] duration-300 ease-in-out md:shadow-none ${isTopNav ? "md:hidden" : ""} ${
            sidebarOpen ? "translate-x-0" : isRightSidebar ? "translate-x-full" : "-translate-x-full"
          } ${
            collapsed
              ? isRightSidebar
                ? "md:translate-x-full md:opacity-0 md:invisible"
                : "md:-translate-x-full md:opacity-0 md:invisible"
              : "md:translate-x-0"
          }`}
        >
          {/* Brand */}
          <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-6">
            <button
              type="button"
              onClick={() => navigate("/user/dashboard")}
              className={`flex items-center gap-3 rounded-lg text-left ${focusRing}`}
            >
              <LogoMark size={40} />

              <div className="leading-none">
                <h1 className="text-lg font-semibold tracking-[0.18em] text-emerald-900">
                  BITMAX
                </h1>
                <p className="mt-1.5 text-[11px] tracking-[0.08em] text-slate-400">
                  Support center
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 md:hidden"
            >
              <X size={20} />
            </button>
          </div>

          {/* User card */}
          <div className="mx-4 mt-6 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20">
                {initials || "C"}
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {userName}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {userEmail || "Customer account"}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-slate-200/80 pt-3">
              <span className="h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15" />
              <span className="text-xs text-slate-500">Customer workspace</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-4 py-7 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <p className="mb-3 px-3 text-xs font-medium text-slate-400">
              Workspace
            </p>

            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `group relative flex items-center justify-between rounded-xl px-3.5 py-3 text-sm transition-colors duration-200 ${focusRing} ${
                        isActive
                          ? "bg-emerald-50 font-semibold text-emerald-800"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-emerald-600" />
                        )}

                        <span className="flex items-center gap-3">
                          <Icon
                            size={19}
                            strokeWidth={1.9}
                            className={
                              isActive
                                ? "text-emerald-700"
                                : "text-slate-400 group-hover:text-slate-600"
                            }
                          />
                          {item.name}
                        </span>

                        {isActive && (
                          <ChevronRight size={16} className="text-emerald-600" />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>

            <div className="mt-8 border-t border-slate-100 pt-5">
              <p className="mb-3 px-3 text-xs font-medium text-slate-400">
                Account
              </p>

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  navigate("/user/profile");
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
              >
                <Settings size={19} className="text-slate-400" />
                Account settings
              </button>
            </div>
          </nav>

          {/* Logout */}
          <div className="border-t border-slate-100 p-4">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut size={18} />
              {loggingOut ? "Logging out..." : "Sign out"}
            </button>

            <p className="mt-4 text-center text-[10px] text-slate-400">
              BitMax Support Portal
            </p>
          </div>
        </aside>

        {/* Main content */}
        <div
          className={`min-h-screen min-w-0 transition-[margin] duration-300 ease-in-out ${userMarginCls}`}
        >
          {/* Topbar */}
          <header className={`crm-header ${layoutConfig.headerPosition === "static" ? "relative" : "sticky top-0"} z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 px-4 backdrop-blur-xl sm:px-6 lg:px-9`}>
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className={`rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 md:hidden ${focusRing}`}
              >
                <Menu size={20} />
              </button>

              <button
                type="button"
                onClick={toggle}
                aria-label={collapsed ? "Restore sidebar" : "Collapse sidebar"}
                title={collapsed ? "Restore sidebar" : "Collapse sidebar"}
                className={`hidden rounded-xl border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 md:block ${focusRing}`}
              >
                {collapsed ? (
                  <PanelLeftOpen size={20} />
                ) : (
                  <PanelLeftClose size={20} />
                )}
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>Workspace</span>
                  <ChevronRight size={13} />
                  <span className="truncate font-medium text-emerald-700">
                    {currentPage}
                  </span>
                </div>

                <h2 className="mt-1 truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                  {currentPage}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden text-right sm:block">
                <p className="max-w-40 truncate text-sm font-semibold text-slate-900">
                  {userName}
                </p>
                <p className="text-xs text-slate-500">Customer</p>
              </div>

              <button
                type="button"
                aria-label="Open profile"
                onClick={() => navigate("/user/profile")}
                className={`flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-sm font-semibold text-white shadow-sm shadow-emerald-900/20 ring-2 ring-white transition hover:bg-emerald-800 ${focusRing}`}
              >
                {initials || "C"}
              </button>
            </div>
          </header>

          {isTopNav && (
            <nav className="hidden md:flex flex-wrap items-center gap-2 border-b border-line/60 px-6 py-2.5 crm-header">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        isActive
                          ? "bg-brand-700 text-white shadow-sm"
                          : "text-slate-600 hover:bg-slate-100"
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
          <main className={`mx-auto w-full ${userContentWidthCls} p-4 sm:p-6 lg:p-8`}>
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
      </div>

      <FloatingDock
        visible={collapsed}
        items={navItems}
        actions={[
          {
            key: "logout",
            name: loggingOut ? "Logging out..." : "Sign out",
            short: "Sign out",
            icon: LogOut,
            tone: "danger",
            onClick: handleLogout,
            disabled: loggingOut,
          },
        ]}
        onRestore={expand}
      />

      <AIChatWidget />
    </>
  );
};

export default UserLayout;