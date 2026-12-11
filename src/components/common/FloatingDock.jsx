import { useEffect, useMemo, useState } from "react";
import { NavLink, matchPath, useLocation } from "react-router-dom";
import { PanelLeftOpen } from "lucide-react";

/**
 * FloatingDock - white + green glass pill navigation.
 * ------------------------------------------------------------------
 * Desktop: appears when the sidebar is collapsed.
 * Mobile / small tablets: always shown as the floating bottom navigation
 * (the hamburger drawer still works).
 *
 * The dock owns no navigation data: layouts pass the same items the sidebar
 * renders. Items are real <NavLink>s with `end`, so routes and active
 * states behave exactly like the sidebar.
 *
 * Props
 *  - visible    show on desktop (collapsed state); mobile always shows
 *  - items      [{ name, short?, path?, icon, disabled?, hint? }]
 *  - actions    [{ key, name, short?, icon, onClick, disabled?, tone? }]
 *  - onRestore  brings the original sidebar back (desktop only)
 *
 * Geometry is fixed (every cell is --cell wide) so the active bubble moves
 * with one CSS transform. Colours use explicit values, so they stay correct
 * in light and dark mode.
 */

const SPRING = "ease-[cubic-bezier(0.34,1.3,0.64,1)]";

const useIsMobile = () => {
  const query = "(max-width: 767px)";
  const [mobile, setMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setMobile(e.matches);
    mq.addEventListener("change", onChange);
    setMobile(mq.matches);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return mobile;
};

const Tooltip = ({ children, lifted }) => (
  <span
    role="tooltip"
    style={{ bottom: lifted ? "calc(100% + 34px)" : "calc(100% + 12px)" }}
    className="pointer-events-none absolute left-1/2 z-20 hidden -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-full bg-brand-900 px-3 py-1.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition duration-150 md:block group-hover:translate-y-0 group-hover:opacity-100 group-hover:delay-200 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 dark:bg-[#dcebe2] dark:text-brand-900"
  >
    {children}
  </span>
);

const Label = ({ children, active }) => (
  <span
    className={`mt-1 max-w-full truncate px-0.5 text-[10px] leading-3 tracking-wide transition-colors duration-300 ${
      active
        ? "font-semibold text-brand-900 dark:text-[#bfe8d0]"
        : "font-medium text-[#6b7a72] group-hover:text-brand-900 max-sm:hidden dark:text-[#8c9d94] dark:group-hover:text-[#dcebe2]"
    }`}
  >
    {children}
  </span>
);

const cellBase =
  "group relative z-10 flex h-full w-[var(--cell)] shrink-0 flex-col items-center justify-end rounded-full pb-[7px] outline-none focus-visible:ring-2 focus-visible:ring-brand-600/50";
const cellIdleSmall = "max-sm:justify-center max-sm:pb-0";

const iconIdle =
  "text-[#7b8a82] group-hover:text-brand-600 dark:text-[#8c9d94] dark:group-hover:text-brand-400";

const FloatingDock = ({ visible, items, actions = [], onRestore }) => {
  const { pathname } = useLocation();
  const isMobile = useIsMobile();
  const show = visible || isMobile;

  /* ---- mount / unmount with enter + exit animation ---- */
  const [mounted, setMounted] = useState(show);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (show) {
      setMounted(true);
      let inner;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        if (inner) cancelAnimationFrame(inner);
      };
    }
    setShown(false);
    const t = setTimeout(() => setMounted(false), 320);
    return () => clearTimeout(t);
  }, [show]);

  /* ---- same active rule as the sidebar NavLinks (`end`) ---- */
  const activeIndex = useMemo(
    () =>
      items.findIndex(
        (item) =>
          item.path && matchPath({ path: item.path, end: true }, pathname)
      ),
    [items, pathname]
  );
  const hasActive = activeIndex > -1;

  if (!mounted) return null;

  // restore is meaningless on mobile (the drawer is the "sidebar" there)
  const cellCount = items.length + actions.length + (isMobile ? 0 : 1);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 md:bottom-5">
      <nav
        aria-label="Primary navigation"
        style={{
          "--pad": "8px",
          // shrink cells on narrow screens so the dock never overflows
          "--cell": `min(72px, calc((100vw - 24px - 16px - 12px) / ${cellCount}))`,
          "--bubble": "min(56px, calc(var(--cell) + 6px))",
          padding: "0 var(--pad)",
          opacity: shown ? 1 : 0,
          transform: shown
            ? "translateY(0) scale(1)"
            : "translateY(14px) scale(0.92)",
          transitionDelay: shown && visible && !isMobile ? "120ms" : "0ms",
          pointerEvents: shown ? "auto" : "none",
        }}
        className={`glass relative flex h-16 max-w-full items-stretch rounded-full transition-[opacity,transform] duration-300 ${SPRING} motion-reduce:transition-none`}
      >
        {/* Active bubble - protrudes above the pill and slides between items */}
        <span
          aria-hidden="true"
          style={{
            width: "var(--bubble)",
            height: "var(--bubble)",
            left: "calc(var(--pad) + (var(--cell) - var(--bubble)) / 2)",
            top: "-22px",
            opacity: hasActive ? 1 : 0,
            transform: `translateX(calc(var(--cell) * ${Math.max(
              activeIndex,
              0
            )})) scale(${hasActive ? 1 : 0.6})`,
          }}
          className={`pointer-events-none absolute z-0 rounded-full border-[4px] border-white/90 bg-brand-600 shadow-[0_12px_26px_-6px_rgba(31,122,77,0.65)] transition-[transform,opacity] duration-500 ${SPRING} motion-reduce:transition-none dark:border-[#121b16]/90 dark:bg-[#2a9560]`}
        />

        {/* Navigation items */}
        {items.map((item, i) => {
          const Icon = item.icon;
          const active = i === activeIndex;
          const label = item.short || item.name;

          const inner = (
            <>
              <span
                className={`flex h-5 w-5 items-center justify-center transition-[transform,color] duration-500 ${SPRING} motion-reduce:transition-none ${
                  active ? "text-white" : iconIdle
                }`}
                style={{
                  transform: active
                    ? "translateY(-23px) scale(1.25)"
                    : "translateY(0) scale(1)",
                }}
              >
                <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />
              </span>
              <Label active={active}>{label}</Label>
              <Tooltip lifted={active}>
                {item.hint ? `${item.name} · ${item.hint}` : item.name}
              </Tooltip>
            </>
          );

          if (item.disabled || !item.path) {
            return (
              <span
                key={item.name}
                aria-disabled="true"
                className={`${cellBase} ${cellIdleSmall} cursor-not-allowed opacity-45`}
              >
                {inner}
              </span>
            );
          }

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              aria-label={item.name}
              className={`${cellBase} ${active ? "" : cellIdleSmall}`}
            >
              {inner}
            </NavLink>
          );
        })}

        {/* Utility actions + restore */}
        <span
          aria-hidden="true"
          className="mx-0.5 my-3.5 w-px shrink-0 bg-brand-900/12 dark:bg-white/10"
        />

        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.key}
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              aria-label={action.name}
              className={`${cellBase} ${cellIdleSmall} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center transition-colors duration-300 ${
                  action.tone === "danger"
                    ? "text-[#7b8a82] group-hover:text-rose-500 dark:text-[#8c9d94]"
                    : iconIdle
                }`}
              >
                <Icon size={20} strokeWidth={1.7} />
              </span>
              <Label>{action.short || action.name}</Label>
              <Tooltip>{action.name}</Tooltip>
            </button>
          );
        })}

        {!isMobile && (
          <button
            type="button"
            onClick={onRestore}
            aria-label="Restore sidebar"
            className={`${cellBase}`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center transition-colors duration-300 ${iconIdle}`}
            >
              <PanelLeftOpen size={20} strokeWidth={1.7} />
            </span>
            <Label>Sidebar</Label>
            <Tooltip>Restore sidebar</Tooltip>
          </button>
        )}
      </nav>
    </div>
  );
};

export default FloatingDock;
