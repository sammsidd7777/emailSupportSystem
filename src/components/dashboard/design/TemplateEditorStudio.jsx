import React, { useState } from "react";
import {
  Check,
  History,
  Laptop,
  Moon,
  RotateCcw,
  Save,
  Smartphone,
  Sun,
  Tablet,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import TemplateRenderer from "../reusable/TemplateRenderer";
import { FALLBACK_DESIGN_TEMPLATE } from "../../../design/templateRegistry";
import {
  useCreateDashboardTemplateMutation,
  useGetTemplateVersionsQuery,
  useRestoreTemplateDefaultMutation,
  useRestoreTemplateVersionMutation,
  useUpdateDashboardTemplateMutation,
} from "../../../services/RTK/dashboardDesignApi";

const COLOR_FIELDS = [
  { key: "primary", label: "Primary" },
  { key: "secondary", label: "Secondary" },
  { key: "accent", label: "Accent" },
  { key: "background", label: "App Bg" },
  { key: "sidebar", label: "Sidebar Bg" },
  { key: "header", label: "Header Bg" },
  { key: "surface", label: "Surface" },
  { key: "cardBackground", label: "Card Bg" },
  { key: "text", label: "Text Color" },
  { key: "buttonText", label: "Btn Text" },
  { key: "border", label: "Border" },
];

function cloneTemplateDraft(tpl, isCreating) {
  const base = tpl || FALLBACK_DESIGN_TEMPLATE;
  return JSON.parse(
    JSON.stringify({
      templateId: isCreating ? "" : base.templateId || "",
      name: isCreating ? "Custom Studio Theme" : base.name || "",
      description: isCreating ? "" : base.description || "",
      category: base.category || "custom",
      layoutType: base.layoutType || "emerald-sidebar",
      status: base.status || "ACTIVE",
      isBuiltIn: isCreating ? false : Boolean(base.isBuiltIn),
      compatibleRoles:
        Array.isArray(base.compatibleRoles) && base.compatibleRoles.length
          ? base.compatibleRoles
          : ["admin", "supportAgent", "customer"],
      themeConfiguration: {
        mode: base.themeConfiguration?.mode || "light",
        supportsDarkMode: base.themeConfiguration?.supportsDarkMode !== false,
        colors: { ...(FALLBACK_DESIGN_TEMPLATE.themeConfiguration.colors), ...(base.themeConfiguration?.colors || {}) },
        darkColors: {
          ...(FALLBACK_DESIGN_TEMPLATE.themeConfiguration.darkColors),
          ...(base.themeConfiguration?.darkColors || base.themeConfiguration?.colors || {}),
        },
        typography: {
          fontFamily: base.themeConfiguration?.typography?.fontFamily || "Inter, Arial, sans-serif",
        },
        shape: {
          borderRadius: base.themeConfiguration?.shape?.borderRadius || "rounded",
          spacing: base.themeConfiguration?.shape?.spacing || "comfortable",
          shadowStyle: base.themeConfiguration?.shape?.shadowStyle || "soft",
        },
      },
      layoutConfiguration: {
        ...FALLBACK_DESIGN_TEMPLATE.layoutConfiguration,
        ...(base.layoutConfiguration || {}),
      },
      componentConfiguration: {
        ...FALLBACK_DESIGN_TEMPLATE.componentConfiguration,
        ...(base.componentConfiguration || {}),
      },
    })
  );
}

export default function TemplateEditorStudio({
  initialTemplate,
  isCreating = false,
  registry = { layouts: [], roles: [], fonts: [] },
  onSaved,
  onCancel,
}) {
  const [draft, setDraft] = useState(() => cloneTemplateDraft(initialTemplate, isCreating));
  const [editorTab, setEditorTab] = useState("basic");
  const [paletteEditMode, setPaletteEditMode] = useState("light");
  const [previewMode, setPreviewMode] = useState(
    initialTemplate?.themeConfiguration?.mode || "light"
  );
  const [viewport, setViewport] = useState("desktop");
  const [previewRole, setPreviewRole] = useState(
    initialTemplate?.compatibleRoles?.[0] || "admin"
  );
  const [changeDescription, setChangeDescription] = useState("");

  const [createTemplate, { isLoading: isCreatingReq }] = useCreateDashboardTemplateMutation();
  const [updateTemplate, { isLoading: isUpdatingReq }] = useUpdateDashboardTemplateMutation();
  const [restoreDefault, { isLoading: isRestoringDef }] = useRestoreTemplateDefaultMutation();
  const [restoreVersion, { isLoading: isRestoringVer }] = useRestoreTemplateVersionMutation();

  const { data: versions = [], isFetching: loadingVersions } = useGetTemplateVersionsQuery(
    draft.templateId,
    { skip: isCreating || !draft.templateId }
  );

  const toggleRole = (roleKey) => {
    setDraft((prev) => {
      const exists = prev.compatibleRoles.includes(roleKey);
      const next = exists
        ? prev.compatibleRoles.filter((r) => r !== roleKey)
        : [...prev.compatibleRoles, roleKey];
      return { ...prev, compatibleRoles: next.length ? next : prev.compatibleRoles };
    });
  };

  const updateColor = (modeKey, field, value) => {
    const target = modeKey === "dark" ? "darkColors" : "colors";
    setDraft((prev) => ({
      ...prev,
      themeConfiguration: {
        ...prev.themeConfiguration,
        [target]: {
          ...prev.themeConfiguration[target],
          [field]: value,
        },
      },
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (isCreating) {
        const res = await createTemplate({
          ...draft,
          changeDescription: changeDescription || "Created custom template",
        }).unwrap();
        toast.success("Template created successfully");
        onSaved?.(res?.data || draft);
      } else {
        const res = await updateTemplate({
          ...draft,
          changeDescription: changeDescription || "Updated template styling and configuration",
        }).unwrap();
        toast.success("Template changes saved");
        setChangeDescription("");
        onSaved?.(res?.data || draft);
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save template");
    }
  };

  const handleRestoreDefault = async () => {
    if (isCreating || !draft.isBuiltIn) {
      setDraft(cloneTemplateDraft(initialTemplate, isCreating));
      toast.success("Reverted unsaved edits");
      return;
    }
    try {
      const res = await restoreDefault(draft.templateId).unwrap();
      if (res?.data) {
        setDraft(cloneTemplateDraft(res.data, false));
      }
      toast.success("Built-in template defaults restored");
    } catch (err) {
      toast.error(err?.data?.message || "Could not restore default");
    }
  };

  const handleRestoreVersion = async (versionNum) => {
    try {
      const res = await restoreVersion({
        templateId: draft.templateId,
        version: versionNum,
      }).unwrap();
      if (res?.data) {
        setDraft(cloneTemplateDraft(res.data, false));
      }
      toast.success(`Restored version v${versionNum}`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to restore version");
    }
  };

  const busy = isCreatingReq || isUpdatingReq || isRestoringDef || isRestoringVer;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Configuration Form Panel */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-5 rounded-2xl border p-4 sm:p-5 space-y-4"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: "var(--line)" }}>
          <div>
            <h3 className="text-base font-bold">
              {isCreating ? "Create Dashboard Template" : `Customize: ${draft.name}`}
            </h3>
            <p className="text-xs opacity-70">
              Live changes update the preview without altering active user sessions until saved.
            </p>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg p-1.5 hover:bg-neutral-100"
              aria-label="Close studio"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Studio Sub-tabs */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "basic", label: "Basic Info" },
            { id: "theme", label: "Theme & Colors" },
            { id: "layout", label: "Layout Grid" },
            { id: "components", label: "Components" },
            ...(!isCreating ? [{ id: "versions", label: `Versions (${versions.length})` }] : []),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEditorTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                editorTab === tab.id
                  ? "bg-brand-700 text-white"
                  : "bg-surface-muted hover:bg-neutral-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {editorTab === "basic" && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Template Name</label>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 bg-transparent"
                  style={{ borderColor: "var(--line)" }}
                  placeholder="e.g. Emerald Operations"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Unique Template ID</label>
                <input
                  type="text"
                  required
                  disabled={!isCreating}
                  value={draft.templateId}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      templateId: e.target.value.toLowerCase().replace(/[^a-z0-9-_]+/g, "-"),
                    })
                  }
                  className="w-full rounded-xl border px-3 py-2 bg-transparent disabled:opacity-60"
                  style={{ borderColor: "var(--line)" }}
                  placeholder="e.g. crm-emerald-v2"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Description</label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 bg-transparent"
                style={{ borderColor: "var(--line)" }}
                placeholder="Describe when Admin should assign this design..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  <option value="executive">Executive</option>
                  <option value="workspace">Workspace</option>
                  <option value="portal">Portal</option>
                  <option value="analytics">Analytics</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Layout Architecture</label>
                <select
                  value={draft.layoutType}
                  onChange={(e) => setDraft({ ...draft, layoutType: e.target.value })}
                  className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {(registry.layouts || []).map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Status</label>
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                  className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Compatible Roles</label>
              <div className="flex flex-wrap gap-2">
                {(registry.roles || []).map((r) => {
                  const checked = draft.compatibleRoles.includes(r.roleKey);
                  return (
                    <button
                      key={r.roleKey}
                      type="button"
                      onClick={() => toggleRole(r.roleKey)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        checked ? "bg-brand-700 text-white border-brand-700" : "border-line"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                      {r.roleLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {editorTab === "theme" && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Editing Palette:</span>
                <button
                  type="button"
                  onClick={() => {
                    setPaletteEditMode("light");
                    setPreviewMode("light");
                  }}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    paletteEditMode === "light" ? "bg-brand-700 text-white" : "bg-surface-muted"
                  }`}
                >
                  Light Palette
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaletteEditMode("dark");
                    setPreviewMode("dark");
                  }}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    paletteEditMode === "dark" ? "bg-brand-700 text-white" : "bg-surface-muted"
                  }`}
                >
                  Dark Palette
                </button>
              </div>

              <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.themeConfiguration.supportsDarkMode}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      themeConfiguration: {
                        ...draft.themeConfiguration,
                        supportsDarkMode: e.target.checked,
                      },
                    })
                  }
                />
                Allow Dark Mode
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {COLOR_FIELDS.map(({ key, label }) => {
                const palette =
                  paletteEditMode === "dark"
                    ? draft.themeConfiguration.darkColors
                    : draft.themeConfiguration.colors;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 rounded-xl border p-2"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{label}</p>
                      <p className="text-[10px] font-mono opacity-65">{palette[key]}</p>
                    </div>
                    <input
                      type="color"
                      value={palette[key] || "#1f7a4d"}
                      onChange={(e) => updateColor(paletteEditMode, key, e.target.value)}
                      className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Default Theme Mode</label>
                <select
                  value={draft.themeConfiguration.mode}
                  onChange={(e) => {
                    const nextMode = e.target.value;
                    setPreviewMode(nextMode);
                    setDraft({
                      ...draft,
                      themeConfiguration: { ...draft.themeConfiguration, mode: nextMode },
                    });
                  }}
                  className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Font Family</label>
                <select
                  value={draft.themeConfiguration.typography.fontFamily}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      themeConfiguration: {
                        ...draft.themeConfiguration,
                        typography: { fontFamily: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {(registry.fonts || ["Inter, Arial, sans-serif"]).map((f) => (
                    <option key={f} value={f}>
                      {f.split(",")[0]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Border Radius</label>
                <select
                  value={draft.themeConfiguration.shape.borderRadius}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      themeConfiguration: {
                        ...draft.themeConfiguration,
                        shape: { ...draft.themeConfiguration.shape, borderRadius: e.target.value },
                      },
                    })
                  }
                  className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  <option value="sharp">Sharp</option>
                  <option value="rounded">Rounded</option>
                  <option value="pill">Pill</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Card Shadow & Spacing</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={draft.themeConfiguration.shape.shadowStyle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        themeConfiguration: {
                          ...draft.themeConfiguration,
                          shape: { ...draft.themeConfiguration.shape, shadowStyle: e.target.value },
                        },
                      })
                    }
                    className="rounded-xl border px-2 py-2 bg-surface"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <option value="flat">Flat</option>
                    <option value="soft">Soft</option>
                    <option value="elevated">Elevated</option>
                  </select>
                  <select
                    value={draft.themeConfiguration.shape.spacing}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        themeConfiguration: {
                          ...draft.themeConfiguration,
                          shape: { ...draft.themeConfiguration.shape, spacing: e.target.value },
                        },
                      })
                    }
                    className="rounded-xl border px-2 py-2 bg-surface"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <option value="compact">Compact</option>
                    <option value="comfortable">Comfortable</option>
                    <option value="spacious">Spacious</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {editorTab === "layout" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              {
                key: "sidebarPosition",
                label: "Sidebar Position",
                opts: [
                  { v: "left", l: "Left Rail" },
                  { v: "right", l: "Right Rail" },
                  { v: "top", l: "Top Bar" },
                ],
              },
              {
                key: "sidebarWidth",
                label: "Sidebar Width",
                opts: [
                  { v: "narrow", l: "Narrow" },
                  { v: "default", l: "Default" },
                  { v: "wide", l: "Wide" },
                ],
              },
              {
                key: "headerPosition",
                label: "Header Position",
                opts: [
                  { v: "sticky", l: "Sticky" },
                  { v: "static", l: "Static" },
                ],
              },
              {
                key: "contentWidth",
                label: "Content Width",
                opts: [
                  { v: "standard", l: "Standard (1440px)" },
                  { v: "wide", l: "Wide (1640px)" },
                  { v: "full", l: "Full Width" },
                ],
              },
              {
                key: "gridLayout",
                label: "KPI Grid Columns",
                opts: [
                  { v: "2-col", l: "2 Columns" },
                  { v: "3-col", l: "3 Columns" },
                  { v: "4-col", l: "4 Columns" },
                ],
              },
              {
                key: "cardArrangement",
                label: "Card Arrangement",
                opts: [
                  { v: "featured-first", l: "Featured Primary Card" },
                  { v: "uniform", l: "Uniform Cards" },
                  { v: "compact-strip", l: "Compact KPI Strip" },
                ],
              },
              {
                key: "navigationStyle",
                label: "Navigation Style",
                opts: [
                  { v: "sidebar-list", l: "Sidebar List" },
                  { v: "pills", l: "Pills" },
                  { v: "tabs", l: "Tabs" },
                ],
              },
              {
                key: "responsiveLayout",
                label: "Responsive Mode",
                opts: [
                  { v: "adaptive", l: "Adaptive Breakpoints" },
                  { v: "mobile-drawer", l: "Mobile Drawer" },
                ],
              },
            ].map((field) => (
              <div key={field.key}>
                <label className="block font-semibold mb-1">{field.label}</label>
                <select
                  value={draft.layoutConfiguration[field.key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      layoutConfiguration: {
                        ...draft.layoutConfiguration,
                        [field.key]: e.target.value,
                      },
                    })
                  }
                  className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {field.opts.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.l}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <label className="sm:col-span-2 flex items-center gap-2 rounded-xl border p-2.5 cursor-pointer" style={{ borderColor: "var(--line)" }}>
              <input
                type="checkbox"
                checked={draft.layoutConfiguration.collapsibleSidebar}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    layoutConfiguration: {
                      ...draft.layoutConfiguration,
                      collapsibleSidebar: e.target.checked,
                    },
                  })
                }
              />
              <span className="font-medium">Allow users to collapse sidebar rail</span>
            </label>
          </div>
        )}

        {editorTab === "components" && (
          <div className="space-y-2.5 text-xs">
            {[
              { key: "showStatCards", label: "Show Dashboard KPI Stat Cards" },
              { key: "showCharts", label: "Show Analytics & SLA Charts" },
              { key: "showTables", label: "Show Ticket / Operational Tables" },
              { key: "showRecentActivity", label: "Show Recent Activity Feed" },
              { key: "showProfileCard", label: "Show Profile Summary Section" },
              { key: "showNotifications", label: "Show Header Notifications Indicator" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded-xl border px-3 py-2.5 cursor-pointer"
                style={{ borderColor: "var(--line)" }}
              >
                <span className="font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  checked={draft.componentConfiguration[item.key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      componentConfiguration: {
                        ...draft.componentConfiguration,
                        [item.key]: e.target.checked,
                      },
                    })
                  }
                />
              </label>
            ))}

            <div>
              <label className="block font-semibold mb-1">Navigation Appearance</label>
              <select
                value={draft.componentConfiguration.navAppearance}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    componentConfiguration: {
                      ...draft.componentConfiguration,
                      navAppearance: e.target.value,
                    },
                  })
                }
                className="w-full rounded-xl border px-2.5 py-2 bg-surface"
                style={{ borderColor: "var(--line)" }}
              >
                <option value="icons-and-labels">Icons + Full Labels</option>
                <option value="minimal">Compact Icons Only</option>
              </select>
            </div>
          </div>
        )}

        {editorTab === "versions" && !isCreating && (
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1 text-xs">
            {loadingVersions ? (
              <p className="opacity-70 py-4 text-center">Loading version snapshots...</p>
            ) : versions.length === 0 ? (
              <p className="opacity-70 py-4 text-center">No version snapshots recorded yet.</p>
            ) : (
              versions.map((ver) => (
                <div
                  key={ver._id}
                  className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
                  style={{ borderColor: "var(--line)" }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-brand-700">v{ver.version}</span>
                      <span className="truncate font-medium">{ver.changeDescription}</span>
                    </div>
                    <p className="text-[11px] opacity-65">
                      {new Date(ver.createdAt).toLocaleString()}
                      {ver.updatedBy?.Name ? ` · by ${ver.updatedBy.Name}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRestoreVersion(ver.version)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium hover:bg-surface-muted"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <History className="h-3 w-3" />
                    Restore
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {editorTab !== "versions" && (
          <div className="pt-2 border-t space-y-3" style={{ borderColor: "var(--line)" }}>
            <input
              type="text"
              value={changeDescription}
              onChange={(e) => setChangeDescription(e.target.value)}
              placeholder="Optional change note (saved in Version History)..."
              className="w-full rounded-xl border px-3 py-2 text-xs bg-transparent"
              style={{ borderColor: "var(--line)" }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleRestoreDefault}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium hover:bg-surface-muted"
                style={{ borderColor: "var(--line)" }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {draft.isBuiltIn && !isCreating ? "Restore Default" : "Reset Draft"}
              </button>

              <div className="flex items-center gap-2">
                {onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-xl border px-3 py-2 text-xs font-medium"
                    style={{ borderColor: "var(--line)" }}
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {busy ? "Saving..." : isCreating ? "Create Template" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Live Preview Stage */}
      <div
        className="xl:col-span-7 rounded-2xl border p-4 space-y-3"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--line)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold">Live Component Preview</h4>
            <p className="text-xs opacity-70">
              Uses real CRM reusable components. Safe sandbox — does not affect live roles yet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={previewRole}
              onChange={(e) => setPreviewRole(e.target.value)}
              className="rounded-lg border px-2.5 py-1.5 text-xs bg-surface"
              style={{ borderColor: "var(--line)" }}
            >
              {(registry.roles || []).map((r) => (
                <option key={r.roleKey} value={r.roleKey}>
                  Role: {r.roleLabel}
                </option>
              ))}
            </select>

            <div className="flex rounded-lg border p-0.5" style={{ borderColor: "var(--line)" }}>
              {[
                { id: "desktop", icon: Laptop, label: "Desktop" },
                { id: "tablet", icon: Tablet, label: "Tablet" },
                { id: "mobile", icon: Smartphone, label: "Mobile" },
              ].map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewport(id)}
                  title={label}
                  className={`rounded-md p-1.5 transition ${
                    viewport === id ? "bg-brand-700 text-white" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>

            {draft.themeConfiguration.supportsDarkMode && (
              <button
                type="button"
                onClick={() => setPreviewMode((m) => (m === "light" ? "dark" : "light"))}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                style={{ borderColor: "var(--line)" }}
              >
                {previewMode === "dark" ? (
                  <>
                    <Sun className="h-3.5 w-3.5" /> Light
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" /> Dark
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <TemplateRenderer
          template={draft}
          previewMode={previewMode}
          viewport={viewport}
          targetRole={previewRole}
        />
      </div>
    </div>
  );
}
