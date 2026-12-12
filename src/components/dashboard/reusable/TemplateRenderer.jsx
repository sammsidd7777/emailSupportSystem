import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { buildTemplateVars } from "../../../theme/applyTheme";
import DashboardLayout from "./DashboardLayout";
import DashboardGrid from "./DashboardGrid";
import DashboardCard from "./DashboardCard";
import DashboardChart from "./DashboardChart";
import DashboardTable from "./DashboardTable";
import DashboardProfile from "./DashboardProfile";
import DashboardNotifications from "./DashboardNotifications";

const ROLE_SAMPLE = {
  admin: {
    brandTag: "Admin Console",
    userName: "Siddharth Kumar",
    roleLabel: "Administrator",
    headerTitle: "Admin Command Center",
    headerSubtitle: "System-wide SLA, agent capacity, and operational oversight",
    nav: [
      { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { key: "tickets", label: "All Tickets", icon: Ticket },
      { key: "agents", label: "Agents", icon: Users },
      { key: "reports", label: "Reports", icon: BarChart3 },
    ],
    cards: [
      { title: "Total Tickets", value: "1,284", subtitle: "+12% this week", badge: "Live", icon: Inbox },
      { title: "Open Queue", value: "94", subtitle: "24 high priority", badge: "SLA 96%", icon: Clock },
      { title: "Resolved Today", value: "148", subtitle: "Avg 18m response", badge: "On Target", icon: CheckCircle2 },
      { title: "Active Agents", value: "18 / 22", subtitle: "Real-time availability", badge: "Online", icon: ShieldCheck },
    ],
  },
  supportAgent: {
    brandTag: "Agent Workspace",
    userName: "Rahul Sharma",
    roleLabel: "Support Agent",
    headerTitle: "Agent Desk",
    headerSubtitle: "Assigned queue, attendance status, and customer replies",
    nav: [
      { key: "dashboard", label: "Overview", icon: LayoutDashboard },
      { key: "tickets", label: "My Tickets", icon: Ticket },
      { key: "chat", label: "Internal Chat", icon: MessageSquare },
    ],
    cards: [
      { title: "Assigned Active", value: "14", subtitle: "3 awaiting reply", badge: "Available", icon: Inbox },
      { title: "In Progress", value: "6", subtitle: "2 escalated threads", badge: "Active", icon: Clock },
      { title: "Resolved Today", value: "19", subtitle: "98% CSAT", badge: "+4 today", icon: CheckCircle2 },
      { title: "Avg Resolution", value: "16m", subtitle: "Faster than team avg", badge: "Top 10%", icon: BarChart3 },
    ],
  },
  customer: {
    brandTag: "Customer Portal",
    userName: "Ananya Verma",
    roleLabel: "Customer Account",
    headerTitle: "Support Portal",
    headerSubtitle: "Track active requests, SLA updates, and recent responses",
    nav: [
      { key: "dashboard", label: "Home", icon: LayoutDashboard },
      { key: "tickets", label: "My Requests", icon: Ticket },
      { key: "updates", label: "Updates", icon: MessageSquare },
    ],
    cards: [
      { title: "Total Submitted", value: "12", subtitle: "All account tickets", badge: "Active", icon: Inbox },
      { title: "In Review", value: "2", subtitle: "Assigned to specialist", badge: "Reply Soon", icon: Clock },
      { title: "Resolved", value: "10", subtitle: "100% closed cleanly", badge: "Verified", icon: CheckCircle2 },
      { title: "First Response", value: "9m", subtitle: "Priority support tier", badge: "SLA Met", icon: ShieldCheck },
    ],
  },
};

const SAMPLE_ROWS = [
  { id: "TKT-2048", subject: "SSO SAML metadata sync issue", priority: "High", status: "In Progress" },
  { id: "TKT-2047", subject: "Invoice tax exemption update", priority: "Medium", status: "Open" },
  { id: "TKT-2046", subject: "Webhook retry threshold inquiry", priority: "Low", status: "Resolved" },
];

const VIEWPORT_WIDTH = {
  desktop: "w-full",
  tablet: "w-[768px] max-w-full mx-auto",
  mobile: "w-[390px] max-w-full mx-auto",
};

export default function TemplateRenderer({
  template,
  previewMode = "light",
  viewport = "desktop",
  targetRole = "admin",
}) {
  const [activeNav, setActiveNav] = useState("dashboard");

  const { tpl, vars } = useMemo(
    () => buildTemplateVars(template, previewMode),
    [template, previewMode]
  );

  const sample = ROLE_SAMPLE[targetRole] || ROLE_SAMPLE.customer;
  const lc = tpl.layoutConfiguration || {};
  const cc = tpl.componentConfiguration || {};

  const forceCols =
    viewport === "mobile"
      ? "grid-cols-1"
      : viewport === "tablet"
      ? "grid-cols-2"
      : lc.cardArrangement === "compact-strip"
      ? "grid-cols-2 lg:grid-cols-4"
      : null;

  const isHeroPortal = tpl.layoutType === "teal-portal";

  return (
    <div
      className="w-full overflow-x-auto rounded-2xl border p-3"
      style={{
        borderColor: "var(--line)",
        backgroundColor: "var(--surface-muted)",
      }}
    >
      <div
        className={`${VIEWPORT_WIDTH[viewport] || VIEWPORT_WIDTH.desktop} overflow-hidden rounded-xl border transition-all duration-300`}
        style={{
          ...vars,
          borderColor: vars["--line"],
          backgroundColor: vars["--app-bg"],
          color: vars["--text"],
          fontFamily: vars["--crm-font-family"],
        }}
      >
        <DashboardLayout
          layoutConfig={lc}
          themeConfig={tpl.themeConfiguration}
          componentConfig={cc}
          brandName="Bitmax CRM"
          brandTag={sample.brandTag}
          navItems={sample.nav}
          activeNavKey={activeNav}
          onSelectNav={setActiveNav}
          headerTitle={sample.headerTitle}
          headerSubtitle={sample.headerSubtitle}
          userName={sample.userName}
          roleLabel={sample.roleLabel}
          showSidebar={viewport !== "mobile"}
        >
          <div className="space-y-4">
            {isHeroPortal && (
              <div
                className="p-5 border"
                style={{
                  borderRadius: vars["--crm-radius"],
                  borderColor: "transparent",
                  color: vars["--crm-btn-text"],
                  background: `linear-gradient(135deg, ${vars["--brand-800"]} 0%, ${vars["--brand-600"]} 60%, ${vars["--brand-400"]} 100%)`,
                }}
              >
                <p className="text-xs uppercase tracking-widest opacity-80">Portal Welcome</p>
                <h3 className="mt-1 text-lg font-bold">Welcome back, {sample.userName}</h3>
                <p className="mt-0.5 text-xs opacity-85">
                  Previewing "{tpl.name}" in {previewMode} mode ({viewport})
                </p>
              </div>
            )}

            {cc.showStatCards !== false && (
              <DashboardGrid
                gridLayout={lc.gridLayout}
                spacing={tpl.themeConfiguration?.shape?.spacing}
                forceCols={forceCols}
              >
                {sample.cards.map((card, index) => (
                  <DashboardCard
                    key={card.title}
                    title={card.title}
                    value={card.value}
                    subtitle={card.subtitle}
                    badge={card.badge}
                    icon={card.icon}
                    featured={
                      index === 0 && lc.cardArrangement === "featured-first" && !isHeroPortal
                    }
                  />
                ))}
              </DashboardGrid>
            )}

            <div
              className={`grid gap-4 ${
                viewport === "mobile"
                  ? "grid-cols-1"
                  : tpl.layoutType === "split-analytics"
                  ? "grid-cols-1 lg:grid-cols-2"
                  : "grid-cols-1 lg:grid-cols-3"
              }`}
            >
              {cc.showCharts !== false && (
                <DashboardChart
                  className={
                    tpl.layoutType === "split-analytics" ? "" : "lg:col-span-2"
                  }
                />
              )}

              <div className="space-y-4">
                {cc.showProfileCard !== false && (
                  <DashboardProfile
                    name={sample.userName}
                    roleLabel={sample.roleLabel}
                  />
                )}
                {cc.showRecentActivity !== false && <DashboardNotifications />}
              </div>
            </div>

            {cc.showTables !== false && (
              <DashboardTable
                title="Live Queue Preview"
                columns={[
                  { key: "id", label: "Ticket ID" },
                  { key: "subject", label: "Subject" },
                  { key: "priority", label: "Priority" },
                  {
                    key: "status",
                    label: "Status",
                    render: (r) => (
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: vars["--brand-50"],
                          color: vars["--brand-800"],
                        }}
                      >
                        {r.status}
                      </span>
                    ),
                  },
                ]}
                rows={SAMPLE_ROWS}
              />
            )}
          </div>
        </DashboardLayout>
      </div>
    </div>
  );
}
