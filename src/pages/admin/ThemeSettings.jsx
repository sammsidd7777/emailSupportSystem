import { useMemo, useState } from "react";
import {
  Palette,
  Save,
  RotateCcw,
  Undo2,
  Sun,
  Moon,
  ShieldCheck,
  LayoutDashboard,
  Ticket,
  Users,
  CheckCircle2,
} from "lucide-react";

import {
  useGetThemeQuery,
  useUpdateThemeMutation,
} from "../../services/RTK/themeApi";
import {
  COLOR_FIELDS,
  DEFAULT_THEME,
  MODE_LABELS,
  MODES,
  ROLE_LABELS,
  ROLES,
} from "../../theme/themeDefaults";
import { sanitizeTheme, writeCachedTheme } from "../../theme/applyTheme";
import { isValidHex, normalizeHex, paletteToCssVars } from "../../theme/colorUtils";

const cx = (...parts) => parts.filter(Boolean).join(" ");

/* ----------------------------- small pieces ---------------------------- */

const Segmented = ({ options, value, onChange, ariaLabel }) => (
  <div
    role="radiogroup"
    aria-label={ariaLabel}
    className="inline-flex rounded-full border border-line bg-surface-muted p-1"
  >
    {options.map((opt) => {
      const active = value === opt.value;
      return (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onChange(opt.value)}
          className={cx(
            "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200",
            active
              ? "bg-brand-900 text-white shadow-sm"
              : "text-neutral-500 hover:text-neutral-900"
          )}
        >
          {opt.icon}
          {opt.label}
        </button>
      );
    })}
  </div>
);

/** Color picker plus hex text field. Invalid hex is flagged, not applied. */
const ColorField = ({ field, value, onCommit }) => {
  const [text, setText] = useState(value);
  const [touched, setTouched] = useState(false);
  const valid = isValidHex(text);

  // Keep the text box in sync when the value changes from the picker or a reset.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  const commitText = () => {
    setTouched(true);
    const normalized = normalizeHex(text);
    if (normalized) {
      onCommit(normalized);
      setText(normalized);
    }
  };

  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 py-3">
      <input
        type="color"
        aria-label={`${field.label} color`}
        value={normalizeHex(value) ?? "#000000"}
        onChange={(e) => onCommit(e.target.value)}
        className="h-11 w-11 cursor-pointer rounded-xl border border-line bg-surface p-1"
      />
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <label className="text-sm font-medium text-neutral-800">
            {field.label}
          </label>
          <input
            type="text"
            value={text}
            spellCheck={false}
            aria-label={`${field.label} hex value`}
            aria-invalid={touched && !valid}
            onChange={(e) => {
              setText(e.target.value);
              setTouched(false);
            }}
            onBlur={commitText}
            onKeyDown={(e) => e.key === "Enter" && commitText()}
            className={cx(
              "w-28 rounded-lg border bg-surface px-2.5 py-1.5 font-mono text-xs uppercase text-neutral-800 outline-none transition focus:ring-2 focus:ring-brand-400/40",
              valid || !touched ? "border-line" : "border-red-400"
            )}
          />
        </div>
        <p className="mt-0.5 text-xs text-neutral-400">{field.hint}</p>
      </div>
    </div>
  );
};

/** Mini dashboard that renders the palette under edit, isolated from the app. */
const ThemePreview = ({ palette, mode, roleLabel }) => {
  const vars = useMemo(() => paletteToCssVars(palette), [palette]);
  const isDark = mode === "dark";

  return (
    <div
      className={cx(
        "overflow-hidden rounded-3xl border border-line bg-app p-4 text-neutral-900 sm:p-5",
        isDark && "dark"
      )}
      style={vars}
      aria-label={`${roleLabel} ${mode} preview`}
    >
      <div className="flex gap-4">
        {/* Sidebar */}
        <div className="hidden w-40 shrink-0 rounded-2xl bg-surface-muted p-3 sm:block">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-7 w-7 rounded-full border-2 border-brand-600" />
            <span className="text-sm font-semibold text-brand-900">BitMax</span>
          </div>
          {[
            { label: "Dashboard", icon: LayoutDashboard, active: true },
            { label: "Tickets", icon: Ticket },
            { label: "Users", icon: Users },
          ].map((item) => (
            <div
              key={item.label}
              className={cx(
                "mb-1 flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium",
                item.active
                  ? "bg-brand-50 text-brand-800"
                  : "text-neutral-500"
              )}
            >
              <item.icon size={14} className={item.active ? "text-brand-600" : ""} />
              {item.label}
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-lg font-semibold text-brand-900">{roleLabel} Dashboard</p>
              <p className="text-xs text-neutral-500">Live preview of this palette</p>
            </div>
            <button
              type="button"
              className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Primary action
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-brand-900 p-4 text-white">
              <p className="text-xs text-white/70">Total tickets</p>
              <p className="mt-1 text-2xl font-bold">16</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4">
              <p className="text-xs text-neutral-500">Open tickets</p>
              <p className="mt-1 text-2xl font-bold text-neutral-900">4</p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-4">
            <input
              readOnly
              value=""
              placeholder="Search tickets..."
              className="mb-3 w-full rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-neutral-700 placeholder:text-neutral-400"
              aria-label="Preview search field"
            />
            <div className="flex items-center justify-between border-t border-line py-2.5">
              <span className="text-xs text-neutral-800">#1042 Billing question</span>
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700">
                In progress
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-line py-2.5">
              <span className="text-xs text-neutral-800">#1043 Login issue</span>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-medium text-neutral-600">
                Open
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-neutral-700"
            >
              Secondary
            </button>
            <button
              type="button"
              className="rounded-full bg-brand-100 px-4 py-2 text-xs font-medium text-brand-800"
            >
              Accent
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------- page -------------------------------- */

export default function ThemeSettings() {
  const { data, isLoading, isError, refetch } = useGetThemeQuery();
  const [updateTheme, { isLoading: saving }] = useUpdateThemeMutation();

  const baseline = useMemo(() => sanitizeTheme(data ?? DEFAULT_THEME), [data]);

  // draft is null until the Admin edits something, so the page always mirrors saved data.
  const [draft, setDraft] = useState(null);
  const [activeRole, setActiveRole] = useState("admin");
  const [editMode, setEditMode] = useState("light");
  const [status, setStatus] = useState(null); // { type: "success" | "error", text }

  const working = draft ?? baseline;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(baseline);
  const palette = working.roles[activeRole][editMode];

  const edit = (mutator) => {
    setStatus(null);
    setDraft((prev) => {
      const next = structuredClone(prev ?? baseline);
      mutator(next);
      return next;
    });
  };

  const setSiteMode = (mode) => edit((t) => { t.mode = mode; });

  const setColor = (key, value) =>
    edit((t) => { t.roles[activeRole][editMode][key] = value; });

  const handleReset = () =>
    edit((t) => {
      t.roles[activeRole][editMode] = structuredClone(
        DEFAULT_THEME.roles[activeRole][editMode]
      );
    });

  const handleDiscard = () => {
    setDraft(null);
    setStatus(null);
  };

  const handleSave = async () => {
    try {
      const saved = await updateTheme(working).unwrap();
      const next = sanitizeTheme(saved ?? working);
      writeCachedTheme(next);
      setDraft(null);
      setStatus({ type: "success", text: "Theme saved and applied to all users." });
    } catch (err) {
      const message =
        err?.data?.message ||
        (err?.status === 403
          ? "Only administrators can change theme settings."
          : "Could not save the theme. Please try again.");
      setStatus({ type: "error", text: message });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-brand-700">
            <Palette size={18} />
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">
              Admin only
            </span>
          </div>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-brand-900 sm:text-4xl">
            Theme Settings
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-neutral-500">
            Control the colors for each role and the site-wide light or dark mode.
            Changes apply to everyone after you save.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {dirty && (
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-surface-muted"
            >
              <Undo2 size={16} /> Discard
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-surface-muted"
          >
            <RotateCcw size={16} /> Reset this palette
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-2 rounded-full bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={16} /> {saving ? "Saving..." : "Save & apply"}
          </button>
        </div>
      </div>

      {status && (
        <div
          role="status"
          className={cx(
            "flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm",
            status.type === "success"
              ? "border-brand-200 bg-brand-50 text-brand-800"
              : "border-red-200 bg-red-50 text-red-700"
          )}
        >
          {status.type === "success" && <CheckCircle2 size={16} />}
          {status.text}
        </div>
      )}

      {isError && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span>Could not load the saved theme. Showing defaults.</span>
          <button type="button" onClick={refetch} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Controls */}
        <div className="space-y-6 xl:col-span-5">
          {/* Site mode */}
          <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-neutral-900">Site mode</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Applies to Admin, Agent and Customer interfaces. Users cannot override it.
                </p>
              </div>
              <ShieldCheck size={20} className="shrink-0 text-brand-600" />
            </div>
            <div className="mt-4">
              <Segmented
                ariaLabel="Site mode"
                value={working.mode}
                onChange={setSiteMode}
                options={[
                  { value: "light", label: MODE_LABELS.light, icon: <Sun size={15} /> },
                  { value: "dark", label: MODE_LABELS.dark, icon: <Moon size={15} /> },
                ]}
              />
            </div>
          </section>

          {/* Palette editor */}
          <section className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
            <h3 className="text-base font-semibold text-neutral-900">Role palette</h3>
            <p className="mt-1 text-sm text-neutral-500">
              Choose a role and the palette variant you want to edit.
            </p>

            <div className="mt-4 space-y-3">
              <Segmented
                ariaLabel="Role"
                value={activeRole}
                onChange={setActiveRole}
                options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
              />
              <Segmented
                ariaLabel="Palette variant"
                value={editMode}
                onChange={setEditMode}
                options={MODES.map((m) => ({ value: m, label: `${MODE_LABELS[m]} palette` }))}
              />
            </div>

            <div className="mt-4 divide-y divide-line">
              {COLOR_FIELDS.map((field) => (
                <ColorField
                  key={`${activeRole}-${editMode}-${field.key}`}
                  field={field}
                  value={palette[field.key]}
                  onCommit={(value) => setColor(field.key, value)}
                />
              ))}
            </div>
          </section>

          {isLoading && (
            <p className="text-sm text-neutral-400">Loading saved theme...</p>
          )}
        </div>

        {/* Preview */}
        <div className="space-y-3 xl:col-span-7 xl:sticky xl:top-6 xl:self-start">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-neutral-900">Preview</h3>
            <span className="text-xs text-neutral-500">
              {ROLE_LABELS[activeRole]} · {MODE_LABELS[editMode]} palette
            </span>
          </div>
          <ThemePreview
            palette={palette}
            mode={editMode}
            roleLabel={ROLE_LABELS[activeRole]}
          />
          <p className="text-xs text-neutral-400">
            The preview is isolated. Nothing changes for users until you press Save & apply.
          </p>
        </div>
      </div>
    </div>
  );
}
