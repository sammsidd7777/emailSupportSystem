import React, { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Laptop,
  Layers,
  LayoutGrid,
  Moon,
  Plus,
  Power,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sliders,
  Smartphone,
  Sun,
  Tablet,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "react-hot-toast";
import {
  useAssignTemplateToRoleMutation,
  useDeleteDashboardTemplateMutation,
  useDuplicateDashboardTemplateMutation,
  useGetDesignAuditLogsQuery,
  useGetDesignOverviewQuery,
  useGetDesignRegistryQuery,
  useListDashboardTemplatesQuery,
  useListRoleAssignmentsQuery,
  useRegisterCustomRoleMutation,
  useRestoreRoleDefaultMutation,
  useToggleDashboardTemplateStatusMutation,
} from "../../services/RTK/dashboardDesignApi";
import TemplateEditorStudio from "../../components/dashboard/design/TemplateEditorStudio";
import TemplateRenderer from "../../components/dashboard/reusable/TemplateRenderer";

const SECTIONS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "library", label: "Template Library", icon: Layers },
  { id: "assignments", label: "Role Assignments", icon: Users },
  { id: "studio", label: "Customize & Preview", icon: Sliders },
  { id: "logs", label: "Design Activity Logs", icon: Activity },
];

export default function DashboardDesignManagement() {
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [layoutFilter, setLayoutFilter] = useState("");
  const [sortBy, setSortBy] = useState("updatedAt");

  const [studioTemplate, setStudioTemplate] = useState(null);
  const [studioCreating, setStudioCreating] = useState(false);

  const [selectedRoleKey, setSelectedRoleKey] = useState("supportAgent");
  const [candidateTemplateId, setCandidateTemplateId] = useState("");
  const [assignViewport, setAssignViewport] = useState("desktop");
  const [assignMode, setAssignMode] = useState("light");

  const [newRoleOpen, setNewRoleOpen] = useState(false);
  const [newRoleForm, setNewRoleForm] = useState({
    roleKey: "",
    roleLabel: "",
    templateId: "crm-teal-portal",
  });

  const [previewModalTpl, setPreviewModalTpl] = useState(null);
  const [modalViewport, setModalViewport] = useState("desktop");
  const [modalMode, setModalMode] = useState("light");

  const [applyModalTpl, setApplyModalTpl] = useState(null);
  const [applyTargetRole, setApplyTargetRole] = useState("supportAgent");
  const [quickTemplateId, setQuickTemplateId] = useState("");
  const [quickRoleKey, setQuickRoleKey] = useState("supportAgent");

  const { data: overview, isLoading: loadingOverview } = useGetDesignOverviewQuery();
  const { data: registry } = useGetDesignRegistryQuery();
  const { data: templates = [], isFetching: loadingTemplates } = useListDashboardTemplatesQuery({
    search: search || undefined,
    status: statusFilter || undefined,
    layoutType: layoutFilter || undefined,
    sort: sortBy,
  });
  const { data: assignments = [] } = useListRoleAssignmentsQuery();
  const { data: auditLogs = [] } = useGetDesignAuditLogsQuery(60);

  const [duplicateTpl] = useDuplicateDashboardTemplateMutation();
  const [toggleStatus] = useToggleDashboardTemplateStatusMutation();
  const [deleteTpl] = useDeleteDashboardTemplateMutation();
  const [assignToRole, { isLoading: isAssigning }] = useAssignTemplateToRoleMutation();
  const [restoreRoleDef, { isLoading: isRestoringRole }] = useRestoreRoleDefaultMutation();
  const [registerRole, { isLoading: isRegisteringRole }] = useRegisterCustomRoleMutation();

  const selectedRoleData = useMemo(
    () => assignments.find((a) => a.roleKey === selectedRoleKey) || assignments[0] || null,
    [assignments, selectedRoleKey]
  );

  const previewCandidateTpl = useMemo(() => {
    const id = candidateTemplateId || selectedRoleData?.assignedTemplateId;
    return (
      selectedRoleData?.compatibleTemplates?.find((t) => t.templateId === id) ||
      selectedRoleData?.assignedTemplate ||
      templates[0]
    );
  }, [candidateTemplateId, selectedRoleData, templates]);

  const openEditor = (tpl) => {
    setStudioCreating(false);
    setStudioTemplate(tpl);
    setActiveTab("studio");
  };

  const openCreator = () => {
    setStudioCreating(true);
    setStudioTemplate(templates[0] || null);
    setActiveTab("studio");
  };

  const handleDuplicate = async (tpl) => {
    try {
      await duplicateTpl({ templateId: tpl.templateId }).unwrap();
      toast.success(`Duplicated "${tpl.name}"`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to duplicate template");
    }
  };

  const handleToggleStatus = async (tpl) => {
    try {
      const next = tpl.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await toggleStatus({ templateId: tpl.templateId, status: next }).unwrap();
      toast.success(`Template "${tpl.name}" set to ${next}`);
    } catch (err) {
      toast.error(err?.data?.message || "Could not change template status");
    }
  };

  const handleDelete = async (tpl) => {
    if (!window.confirm(`Delete template "${tpl.name}" permanently?`)) return;
    try {
      await deleteTpl(tpl.templateId).unwrap();
      toast.success(`Deleted "${tpl.name}"`);
    } catch (err) {
      toast.error(err?.data?.message || "Cannot delete this template");
    }
  };

  const handleApplyRoleAssignment = async () => {
    if (!selectedRoleData || !previewCandidateTpl) return;
    try {
      await assignToRole({
        roleKey: selectedRoleData.roleKey,
        roleLabel: selectedRoleData.roleLabel,
        templateId: previewCandidateTpl.templateId,
      }).unwrap();
      toast.success(
        `Applied "${previewCandidateTpl.name}" to ${selectedRoleData.roleLabel}`
      );
      setCandidateTemplateId("");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to apply role assignment");
    }
  };

  const handleRestoreRoleDefault = async (roleKey) => {
    try {
      await restoreRoleDef(roleKey).unwrap();
      toast.success("Restored role default dashboard design");
      setCandidateTemplateId("");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to restore default");
    }
  };

  const activeTemplates = useMemo(
    () => templates.filter((t) => t.status === "ACTIVE"),
    [templates]
  );

  const selectedQuickTemplate = useMemo(
    () =>
      activeTemplates.find((t) => t.templateId === quickTemplateId) ||
      activeTemplates[0] ||
      null,
    [activeTemplates, quickTemplateId]
  );

  const quickCompatibleRoles = useMemo(() => {
    const allRoles = assignments.length
      ? assignments
      : (registry?.roles || []).map((r) => ({ roleKey: r.roleKey, roleLabel: r.roleLabel }));
    if (!selectedQuickTemplate?.compatibleRoles?.length) return allRoles;
    return allRoles.filter((r) =>
      selectedQuickTemplate.compatibleRoles.includes(r.roleKey)
    );
  }, [assignments, registry?.roles, selectedQuickTemplate]);

  const effectiveQuickRole = useMemo(
    () =>
      quickCompatibleRoles.find((r) => r.roleKey === quickRoleKey) ||
      quickCompatibleRoles[0] ||
      null,
    [quickCompatibleRoles, quickRoleKey]
  );

  const openApplyModal = (tpl) => {
    if (tpl.status !== "ACTIVE") {
      toast.error("Activate this template first before assigning it to a role.");
      return;
    }
    const rolesList = assignments.length ? assignments : registry?.roles || [];
    const firstCompatible =
      rolesList.find(
        (r) => !tpl.compatibleRoles?.length || tpl.compatibleRoles.includes(r.roleKey)
      )?.roleKey || "supportAgent";
    setApplyTargetRole(firstCompatible);
    setApplyModalTpl(tpl);
  };

  const handleConfirmApplyModal = async (e) => {
    e.preventDefault();
    if (!applyModalTpl || !applyTargetRole) return;
    const targetMeta =
      assignments.find((r) => r.roleKey === applyTargetRole) ||
      registry?.roles?.find((r) => r.roleKey === applyTargetRole);
    try {
      await assignToRole({
        roleKey: applyTargetRole,
        roleLabel: targetMeta?.roleLabel || applyTargetRole,
        templateId: applyModalTpl.templateId,
      }).unwrap();
      toast.success(
        `Applied "${applyModalTpl.name}" to ${targetMeta?.roleLabel || applyTargetRole}`
      );
      setApplyModalTpl(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to apply design to role");
    }
  };

  const handleQuickApply = async (e) => {
    e.preventDefault();
    if (!selectedQuickTemplate || !effectiveQuickRole) return;
    try {
      await assignToRole({
        roleKey: effectiveQuickRole.roleKey,
        roleLabel: effectiveQuickRole.roleLabel,
        templateId: selectedQuickTemplate.templateId,
      }).unwrap();
      toast.success(
        `Applied "${selectedQuickTemplate.name}" to ${effectiveQuickRole.roleLabel}`
      );
    } catch (err) {
      toast.error(err?.data?.message || "Quick assignment failed");
    }
  };

  const handleRegisterRole = async (e) => {
    e.preventDefault();
    try {
      await registerRole(newRoleForm).unwrap();
      toast.success(`Registered role "${newRoleForm.roleLabel}"`);
      setNewRoleOpen(false);
      setNewRoleForm({ roleKey: "", roleLabel: "", templateId: "crm-teal-portal" });
    } catch (err) {
      toast.error(err?.data?.message || "Could not register custom role");
    }
  };

  const stats = overview?.stats || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard Design Management</h1>
          <p className="text-sm opacity-75">
            Centralized template library, theme studio, live previews, and role-based dashboard control.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreator}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          Add New Template
        </button>
      </div>

      {/* Navigation Tabs */}
      <div
        className="flex flex-wrap gap-2 border-b pb-3"
        style={{ borderColor: "var(--line)" }}
      >
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === id
                ? "bg-brand-700 text-white shadow-sm"
                : "bg-surface border border-line hover:bg-surface-muted"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* SECTION 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Quick Assignment Panel */}
          <form
            onSubmit={handleQuickApply}
            className="rounded-2xl border p-4 sm:p-5 space-y-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">Quick Role Design Assignment</h2>
                <p className="text-xs opacity-70">
                  Apply any built-in or custom dashboard template (Admin Green, Agent Purple, Customer Teal, or future templates) to any role in one click.
                </p>
              </div>
              {selectedQuickTemplate && effectiveQuickRole && (
                <button
                  type="button"
                  onClick={() => {
                    setModalMode(selectedQuickTemplate.themeConfiguration?.mode || "light");
                    setPreviewModalTpl(selectedQuickTemplate);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:bg-surface-muted"
                  style={{ borderColor: "var(--line)" }}
                >
                  <Eye className="h-3.5 w-3.5" /> Preview Selected
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
              <div className="md:col-span-5">
                <label className="block font-semibold mb-1">Dashboard Template</label>
                <select
                  value={selectedQuickTemplate?.templateId || ""}
                  onChange={(e) => setQuickTemplateId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {activeTemplates.map((t) => (
                    <option key={t.templateId} value={t.templateId}>
                      {t.name} ({t.layoutType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label className="block font-semibold mb-1">Target Role</label>
                <select
                  value={effectiveQuickRole?.roleKey || ""}
                  onChange={(e) => setQuickRoleKey(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {quickCompatibleRoles.map((r) => (
                    <option key={r.roleKey} value={r.roleKey}>
                      {r.roleLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={isAssigning || !selectedQuickTemplate || !effectiveQuickRole}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isAssigning ? "Applying..." : "Apply Design"}
                </button>
              </div>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: "Total Templates", val: stats.totalTemplates ?? 0 },
              { label: "Active Templates", val: stats.activeTemplates ?? 0 },
              { label: "Inactive Templates", val: stats.inactiveTemplates ?? 0 },
              { label: "Supported Roles", val: stats.totalSupportedRoles ?? 0 },
              { label: "Assigned Designs", val: stats.assignedTemplatesCount ?? 0 },
            ].map((item, idx) => (
              <div
                key={item.label}
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: idx === 0 ? "var(--brand-700)" : "var(--surface)",
                  borderColor: idx === 0 ? "var(--brand-700)" : "var(--line)",
                  color: idx === 0 ? "#ffffff" : "var(--text)",
                }}
              >
                <p className="text-xs font-medium opacity-80">{item.label}</p>
                <p className="mt-2 text-2xl font-bold">{loadingOverview ? "—" : item.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div
              className="lg:col-span-2 rounded-2xl border p-5 space-y-4"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">Active Role-Wise Assignments</h2>
                  <p className="text-xs opacity-70">
                    Current visual design served to every authenticated role
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("assignments")}
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  Manage Assignments
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(overview?.roleAssignments || []).map((ra) => (
                  <div
                    key={ra.roleKey}
                    className="flex items-center justify-between gap-3 rounded-xl border p-3.5"
                    style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-muted)" }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-9 w-9 shrink-0 rounded-xl border"
                        style={{ backgroundColor: ra.primaryColor, borderColor: "var(--line)" }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{ra.roleLabel}</p>
                        <p className="text-xs opacity-75 truncate">{ra.templateName}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRoleKey(ra.roleKey);
                        setCandidateTemplateId("");
                        setActiveTab("assignments");
                      }}
                      className="shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium bg-surface hover:opacity-85"
                      style={{ borderColor: "var(--line)" }}
                    >
                      Change
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="rounded-2xl border p-5 space-y-3"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <h2 className="text-base font-bold">Recently Updated Templates</h2>
              <div className="space-y-2.5">
                {(overview?.recentlyUpdatedTemplates || []).map((t) => (
                  <div
                    key={t.templateId}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{t.name}</p>
                      <p className="text-[11px] opacity-65">
                        v{t.version} · {t.layoutType}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditor(t)}
                      className="rounded-lg px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: TEMPLATE LIBRARY */}
      {activeTab === "library" && (
        <div className="space-y-4">
          <div
            className="rounded-2xl border p-4 flex flex-wrap items-center gap-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates by name or ID..."
                className="w-full rounded-xl border pl-9 pr-3 py-2 text-xs bg-transparent"
                style={{ borderColor: "var(--line)" }}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs bg-surface"
              style={{ borderColor: "var(--line)" }}
            >
              <option value="">All Status</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>

            <select
              value={layoutFilter}
              onChange={(e) => setLayoutFilter(e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs bg-surface"
              style={{ borderColor: "var(--line)" }}
            >
              <option value="">All Layouts</option>
              {(registry?.layouts || []).map((l) => (
                <option key={l.key} value={l.key}>
                  {l.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border px-3 py-2 text-xs bg-surface"
              style={{ borderColor: "var(--line)" }}
            >
              <option value="updatedAt">Sort: Recently Updated</option>
              <option value="name">Sort: Name</option>
              <option value="version">Sort: Version</option>
            </select>
          </div>

          {loadingTemplates ? (
            <p className="py-10 text-center text-sm opacity-70">Loading template library...</p>
          ) : templates.length === 0 ? (
            <p className="py-10 text-center text-sm opacity-70">No templates matched your filters.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {templates.map((tpl) => {
                const colors = tpl.themeConfiguration?.colors || {};
                const assignedList = tpl.assignedRoles || [];
                return (
                  <div
                    key={tpl.templateId}
                    className="rounded-2xl border overflow-hidden flex flex-col justify-between"
                    style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
                  >
                    {/* Live Mini Schematic Header */}
                    <div>
                      <div
                        className="h-28 p-3 flex flex-col justify-between border-b"
                        style={{
                          backgroundColor: colors.background || "#f4f6f5",
                          borderColor: "var(--line)",
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                            style={{
                              backgroundColor: colors.primary,
                              color: colors.buttonText || "#ffffff",
                            }}
                          >
                            {tpl.layoutType}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              tpl.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-neutral-200 text-neutral-700"
                            }`}
                          >
                            {tpl.status}
                          </span>
                        </div>

                        <div className="flex items-end gap-2">
                          <div
                            className="h-11 w-8 rounded-lg border"
                            style={{
                              backgroundColor: colors.sidebar || "#fff",
                              borderColor: colors.border || "#ddd",
                            }}
                          />
                          <div className="flex-1 grid grid-cols-3 gap-1.5">
                            <div
                              className="h-11 rounded-lg"
                              style={{ backgroundColor: colors.primary }}
                            />
                            <div
                              className="h-11 rounded-lg border"
                              style={{
                                backgroundColor: colors.cardBackground || "#fff",
                                borderColor: colors.border || "#ddd",
                              }}
                            />
                            <div
                              className="h-11 rounded-lg border"
                              style={{
                                backgroundColor: colors.surface || "#fff",
                                borderColor: colors.border || "#ddd",
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold">{tpl.name}</h3>
                            <p className="text-[11px] font-mono opacity-65">{tpl.templateId}</p>
                          </div>
                          <span className="rounded-lg bg-surface-muted px-2 py-0.5 text-[11px] font-semibold">
                            v{tpl.version}
                          </span>
                        </div>

                        <p className="text-xs opacity-75 line-clamp-2">
                          {tpl.description || "Configurable CRM dashboard layout template."}
                        </p>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {assignedList.length > 0 ? (
                            assignedList.map((r) => (
                              <span
                                key={r.roleKey}
                                className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-800"
                              >
                                Assigned: {r.roleLabel}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] opacity-55">Not currently assigned</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className="border-t px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      style={{ borderColor: "var(--line)" }}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openApplyModal(tpl)}
                          disabled={tpl.status !== "ACTIVE"}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 font-semibold text-white hover:opacity-95 disabled:opacity-45"
                        >
                          <Send className="h-3.5 w-3.5" /> Apply Design
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setModalMode(tpl.themeConfiguration?.mode || "light");
                            setPreviewModalTpl(tpl);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium hover:bg-surface-muted"
                          style={{ borderColor: "var(--line)" }}
                        >
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditor(tpl)}
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium hover:bg-surface-muted"
                          style={{ borderColor: "var(--line)" }}
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDuplicate(tpl)}
                          title="Duplicate Template"
                          className="rounded-lg border p-1.5 hover:bg-surface-muted"
                          style={{ borderColor: "var(--line)" }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(tpl)}
                          title={tpl.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          className="rounded-lg border p-1.5 hover:bg-surface-muted"
                          style={{ borderColor: "var(--line)" }}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                        {!tpl.isBuiltIn && (
                          <button
                            type="button"
                            onClick={() => handleDelete(tpl)}
                            title="Delete Template"
                            className="rounded-lg border p-1.5 text-red-600 hover:bg-red-50"
                            style={{ borderColor: "var(--line)" }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: ROLE-WISE ASSIGNMENTS */}
      {activeTab === "assignments" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div
            className="xl:col-span-5 rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Select Role to Configure</h2>
                <p className="text-xs opacity-70">One active dashboard template per role</p>
              </div>
              <button
                type="button"
                onClick={() => setNewRoleOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold hover:bg-surface-muted"
                style={{ borderColor: "var(--line)" }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Role
              </button>
            </div>

            <div className="space-y-2">
              {assignments.map((ra) => {
                const isSelected = selectedRoleData?.roleKey === ra.roleKey;
                return (
                  <button
                    key={ra.roleKey}
                    type="button"
                    onClick={() => {
                      setSelectedRoleKey(ra.roleKey);
                      setCandidateTemplateId("");
                    }}
                    className={`w-full text-left rounded-xl border p-3.5 transition flex items-center justify-between gap-3 ${
                      isSelected ? "border-brand-700 bg-brand-50/40" : "hover:bg-surface-muted"
                    }`}
                    style={!isSelected ? { borderColor: "var(--line)" } : undefined}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{ra.roleLabel}</p>
                      <p className="text-xs opacity-70 truncate">
                        Current: {ra.assignedTemplate?.name || ra.assignedTemplateId}
                      </p>
                    </div>
                    <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold bg-surface border border-line">
                      {ra.roleKey}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedRoleData && (
              <div className="pt-3 border-t space-y-3" style={{ borderColor: "var(--line)" }}>
                <label className="block text-xs font-bold">
                  Select Compatible Active Template for {selectedRoleData.roleLabel}
                </label>
                <select
                  value={candidateTemplateId || selectedRoleData.assignedTemplateId}
                  onChange={(e) => setCandidateTemplateId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2.5 text-xs bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {(selectedRoleData.compatibleTemplates || []).map((t) => (
                    <option key={t.templateId} value={t.templateId}>
                      {t.name} ({t.layoutType})
                    </option>
                  ))}
                </select>

                <div
                  className="rounded-xl border p-3 flex items-start gap-2 text-xs bg-amber-50/60 border-amber-200 text-amber-900"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Visual-only update: Assigning an Admin or Agent design never grants additional RBAC permissions or API access.
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isRestoringRole}
                    onClick={() => handleRestoreRoleDefault(selectedRoleData.roleKey)}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium hover:bg-surface-muted"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restore Default
                  </button>

                  <button
                    type="button"
                    disabled={isAssigning}
                    onClick={handleApplyRoleAssignment}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isAssigning ? "Applying..." : "Apply to Role"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div
            className="xl:col-span-7 rounded-2xl border p-4 space-y-3"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">
                  Assignment Preview: {selectedRoleData?.roleLabel}
                </h3>
                <p className="text-xs opacity-70">
                  Template: {previewCandidateTpl?.name || "—"} (preview before confirming Apply)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border p-0.5" style={{ borderColor: "var(--line)" }}>
                  {[
                    { id: "desktop", icon: Laptop },
                    { id: "tablet", icon: Tablet },
                    { id: "mobile", icon: Smartphone },
                  ].map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAssignViewport(id)}
                      className={`rounded-md p-1.5 ${
                        assignViewport === id ? "bg-brand-700 text-white" : "opacity-70"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setAssignMode((m) => (m === "light" ? "dark" : "light"))}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                  style={{ borderColor: "var(--line)" }}
                >
                  {assignMode === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {assignMode === "dark" ? "Light" : "Dark"}
                </button>
              </div>
            </div>

            {previewCandidateTpl && (
              <TemplateRenderer
                template={previewCandidateTpl}
                previewMode={assignMode}
                viewport={assignViewport}
                targetRole={selectedRoleData?.roleKey || "customer"}
              />
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: STUDIO EDITOR & VERSION HISTORY */}
      {activeTab === "studio" && (
        <div className="space-y-4">
          {!studioCreating && templates.length > 0 && (
            <div
              className="rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3"
              style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
            >
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold">Select Template to Customize:</span>
                <select
                  value={(studioTemplate || templates[0])?.templateId || ""}
                  onChange={(e) => {
                    const found = templates.find((t) => t.templateId === e.target.value);
                    if (found) setStudioTemplate(found);
                  }}
                  className="rounded-xl border px-3 py-1.5 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {templates.map((t) => (
                    <option key={t.templateId} value={t.templateId}>
                      {t.name} (v{t.version})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={openCreator}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:bg-surface-muted"
                style={{ borderColor: "var(--line)" }}
              >
                <Plus className="h-3.5 w-3.5" /> New Blank Template
              </button>
            </div>
          )}

          <TemplateEditorStudio
            key={studioCreating ? "new" : (studioTemplate || templates[0])?.templateId || "default"}
            initialTemplate={studioTemplate || templates[0]}
            isCreating={studioCreating}
            registry={registry || { layouts: [], roles: [], fonts: [] }}
            onSaved={(saved) => {
              setStudioCreating(false);
              setStudioTemplate(saved);
            }}
            onCancel={studioCreating ? () => setStudioCreating(false) : undefined}
          />
        </div>
      )}

      {/* SECTION 5: IMMUTABLE DESIGN AUDIT LOGS */}
      {activeTab === "logs" && (
        <div
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
        >
          <div className="border-b px-5 py-3.5" style={{ borderColor: "var(--line)" }}>
            <h2 className="text-base font-bold">Design Activity Logs</h2>
            <p className="text-xs opacity-70">
              Immutable chronological log of template edits, status changes, and role assignments.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  className="border-b"
                  style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-muted)" }}
                >
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Admin</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Template</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log._id} className="border-b last:border-b-0" style={{ borderColor: "var(--line)" }}>
                    <td className="px-4 py-2.5 whitespace-nowrap opacity-75">
                      {new Date(log.CreatedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-medium whitespace-nowrap">{log.ActorName}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
                        {log.ActionType}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] whitespace-nowrap">
                      {log.TargetTemplateId || "—"}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{log.TargetRole || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {previewModalTpl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold">Preview: {previewModalTpl.name}</h3>
                <p className="text-xs opacity-70">ID: {previewModalTpl.templateId}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border p-0.5" style={{ borderColor: "var(--line)" }}>
                  {[
                    { id: "desktop", icon: Laptop },
                    { id: "tablet", icon: Tablet },
                    { id: "mobile", icon: Smartphone },
                  ].map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setModalViewport(id)}
                      className={`rounded-md p-1.5 ${
                        modalViewport === id ? "bg-brand-700 text-white" : "opacity-70"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setModalMode((m) => (m === "light" ? "dark" : "light"))}
                  className="rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                  style={{ borderColor: "var(--line)" }}
                >
                  {modalMode === "dark" ? "Light" : "Dark"}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewModalTpl(null)}
                  className="rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>

            <TemplateRenderer
              template={previewModalTpl}
              previewMode={modalMode}
              viewport={modalViewport}
              targetRole={previewModalTpl.compatibleRoles?.[0] || "admin"}
            />
          </div>
        </div>
      )}

      {/* ONE-CLICK APPLY DESIGN ROLE MODAL */}
      {applyModalTpl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleConfirmApplyModal}
            className="w-full max-w-lg rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold">Apply Dashboard Design to Role</h3>
                <p className="text-xs opacity-70">
                  Select a target role to apply this visual design globally.
                </p>
              </div>
              <span
                className="h-8 w-8 shrink-0 rounded-xl border"
                style={{
                  backgroundColor: applyModalTpl.themeConfiguration?.colors?.primary || "#1f7a4d",
                  borderColor: "var(--line)",
                }}
              />
            </div>

            <div
              className="rounded-xl border p-3 text-xs flex items-center justify-between gap-2"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-muted)" }}
            >
              <div>
                <p className="font-bold text-sm">{applyModalTpl.name}</p>
                <p className="font-mono opacity-65">
                  {applyModalTpl.templateId} · {applyModalTpl.layoutType} · v{applyModalTpl.version}
                </p>
              </div>
              <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[10px] font-semibold text-brand-800">
                {applyModalTpl.status}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold">Select Target Role:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(assignments.length ? assignments : registry?.roles || []).map((role) => {
                  const compatible =
                    !applyModalTpl.compatibleRoles?.length ||
                    applyModalTpl.compatibleRoles.includes(role.roleKey);
                  const selected = applyTargetRole === role.roleKey;
                  return (
                    <button
                      key={role.roleKey}
                      type="button"
                      disabled={!compatible}
                      onClick={() => setApplyTargetRole(role.roleKey)}
                      className={`text-left rounded-xl border p-3 transition disabled:opacity-40 ${
                        selected ? "border-brand-700 bg-brand-50/50" : "hover:bg-surface-muted"
                      }`}
                      style={!selected ? { borderColor: "var(--line)" } : undefined}
                    >
                      <p className="font-bold">{role.roleLabel}</p>
                      <p className="text-[11px] opacity-65 truncate">
                        {compatible
                          ? `Current: ${role.assignedTemplate?.name || role.defaultTemplateId || "Default"}`
                          : "Incompatible template"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="rounded-xl border p-3 flex items-start gap-2 text-xs bg-amber-50/60 border-amber-200 text-amber-900"
            >
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Applying this template updates only visual colors and layout for all{" "}
                <strong>
                  {(assignments.find((r) => r.roleKey === applyTargetRole) ||
                    registry?.roles?.find((r) => r.roleKey === applyTargetRole))
                    ?.roleLabel || applyTargetRole}
                </strong>{" "}
                users. Permissions, routes, and backend RBAC remain unchanged.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setApplyModalTpl(null)}
                className="rounded-xl border px-4 py-2 text-xs font-medium"
                style={{ borderColor: "var(--line)" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isAssigning || !applyTargetRole}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isAssigning ? "Applying..." : "Confirm Apply"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* REGISTER CUSTOM ROLE MODAL */}
      {newRoleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleRegisterRole}
            className="w-full max-w-md rounded-2xl border p-5 space-y-4"
            style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
          >
            <h3 className="text-base font-bold">Register Role in Design Registry</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Role Identifier</label>
                <input
                  type="text"
                  required
                  value={newRoleForm.roleKey}
                  onChange={(e) =>
                    setNewRoleForm({
                      ...newRoleForm,
                      roleKey: e.target.value.toLowerCase().replace(/[^a-z0-9_-]+/g, ""),
                    })
                  }
                  placeholder="e.g. supervisor"
                  className="w-full rounded-xl border px-3 py-2 bg-transparent"
                  style={{ borderColor: "var(--line)" }}
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Display Label</label>
                <input
                  type="text"
                  required
                  value={newRoleForm.roleLabel}
                  onChange={(e) => setNewRoleForm({ ...newRoleForm, roleLabel: e.target.value })}
                  placeholder="e.g. Shift Supervisor"
                  className="w-full rounded-xl border px-3 py-2 bg-transparent"
                  style={{ borderColor: "var(--line)" }}
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Initial Template</label>
                <select
                  value={newRoleForm.templateId}
                  onChange={(e) => setNewRoleForm({ ...newRoleForm, templateId: e.target.value })}
                  className="w-full rounded-xl border px-3 py-2 bg-surface"
                  style={{ borderColor: "var(--line)" }}
                >
                  {templates
                    .filter((t) => t.status === "ACTIVE")
                    .map((t) => (
                      <option key={t.templateId} value={t.templateId}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewRoleOpen(false)}
                className="rounded-xl border px-3 py-2 text-xs font-medium"
                style={{ borderColor: "var(--line)" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isRegisteringRole}
                className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white"
              >
                {isRegisteringRole ? "Adding..." : "Register Role"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
