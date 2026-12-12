import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "../api";

export const dashboardDesignApi = createApi({
  reducerPath: "dashboardDesignApi",

  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    credentials: "include",
  }),

  tagTypes: [
    "ActiveDesign",
    "DesignOverview",
    "DesignRegistry",
    "DesignTemplates",
    "RoleAssignments",
    "DesignVersions",
    "DesignAuditLogs",
  ],

  endpoints: (builder) => ({
    getActiveDashboardDesign: builder.query({
      query: (role) => ({
        url: "/dashboard-design/active",
        params: role ? { role } : undefined,
      }),
      transformResponse: (res) => res?.data ?? res,
      providesTags: ["ActiveDesign"],
    }),

    getDesignOverview: builder.query({
      query: () => "/admin/dashboard-design/overview",
      transformResponse: (res) => res?.data ?? res,
      providesTags: ["DesignOverview", "DesignTemplates", "RoleAssignments"],
    }),

    getDesignRegistry: builder.query({
      query: () => "/admin/dashboard-design/registry",
      transformResponse: (res) => res?.data ?? res,
      providesTags: ["DesignRegistry", "RoleAssignments"],
    }),

    listDashboardTemplates: builder.query({
      query: (params) => ({
        url: "/admin/dashboard-design/templates",
        params: params || undefined,
      }),
      transformResponse: (res) => res?.data ?? [],
      providesTags: ["DesignTemplates"],
    }),

    getDashboardTemplateById: builder.query({
      query: (templateId) => `/admin/dashboard-design/templates/${templateId}`,
      transformResponse: (res) => res?.data ?? res,
      providesTags: (_res, _err, templateId) => [{ type: "DesignTemplates", id: templateId }],
    }),

    createDashboardTemplate: builder.mutation({
      query: (body) => ({
        url: "/admin/dashboard-design/templates",
        method: "POST",
        body,
      }),
      invalidatesTags: ["DesignTemplates", "DesignOverview", "DesignAuditLogs"],
    }),

    updateDashboardTemplate: builder.mutation({
      query: ({ templateId, ...body }) => ({
        url: `/admin/dashboard-design/templates/${templateId}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: [
        "ActiveDesign",
        "DesignTemplates",
        "DesignOverview",
        "RoleAssignments",
        "DesignVersions",
        "DesignAuditLogs",
      ],
    }),

    duplicateDashboardTemplate: builder.mutation({
      query: ({ templateId, ...body }) => ({
        url: `/admin/dashboard-design/templates/${templateId}/duplicate`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["DesignTemplates", "DesignOverview", "DesignAuditLogs"],
    }),

    toggleDashboardTemplateStatus: builder.mutation({
      query: ({ templateId, status }) => ({
        url: `/admin/dashboard-design/templates/${templateId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: [
        "ActiveDesign",
        "DesignTemplates",
        "DesignOverview",
        "RoleAssignments",
        "DesignAuditLogs",
      ],
    }),

    deleteDashboardTemplate: builder.mutation({
      query: (templateId) => ({
        url: `/admin/dashboard-design/templates/${templateId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["DesignTemplates", "DesignOverview", "DesignAuditLogs"],
    }),

    restoreTemplateDefault: builder.mutation({
      query: (templateId) => ({
        url: `/admin/dashboard-design/templates/${templateId}/restore-default`,
        method: "POST",
      }),
      invalidatesTags: [
        "ActiveDesign",
        "DesignTemplates",
        "DesignOverview",
        "RoleAssignments",
        "DesignVersions",
        "DesignAuditLogs",
      ],
    }),

    getTemplateVersions: builder.query({
      query: (templateId) => `/admin/dashboard-design/templates/${templateId}/versions`,
      transformResponse: (res) => res?.data ?? [],
      providesTags: (_res, _err, templateId) => [{ type: "DesignVersions", id: templateId }],
    }),

    restoreTemplateVersion: builder.mutation({
      query: ({ templateId, version }) => ({
        url: `/admin/dashboard-design/templates/${templateId}/versions/${version}/restore`,
        method: "POST",
      }),
      invalidatesTags: [
        "ActiveDesign",
        "DesignTemplates",
        "DesignOverview",
        "RoleAssignments",
        "DesignVersions",
        "DesignAuditLogs",
      ],
    }),

    listRoleAssignments: builder.query({
      query: () => "/admin/dashboard-design/assignments",
      transformResponse: (res) => res?.data ?? [],
      providesTags: ["RoleAssignments", "DesignTemplates"],
    }),

    assignTemplateToRole: builder.mutation({
      query: ({ roleKey, templateId, roleLabel }) => ({
        url: `/admin/dashboard-design/assignments/${roleKey}`,
        method: "PUT",
        body: { templateId, roleLabel },
      }),
      invalidatesTags: [
        "ActiveDesign",
        "RoleAssignments",
        "DesignOverview",
        "DesignTemplates",
        "DesignAuditLogs",
      ],
    }),

    restoreRoleDefault: builder.mutation({
      query: (roleKey) => ({
        url: `/admin/dashboard-design/assignments/${roleKey}/restore-default`,
        method: "POST",
      }),
      invalidatesTags: [
        "ActiveDesign",
        "RoleAssignments",
        "DesignOverview",
        "DesignTemplates",
        "DesignAuditLogs",
      ],
    }),

    registerCustomRole: builder.mutation({
      query: (body) => ({
        url: "/admin/dashboard-design/roles",
        method: "POST",
        body,
      }),
      invalidatesTags: ["DesignRegistry", "RoleAssignments", "DesignOverview", "DesignAuditLogs"],
    }),

    getDesignAuditLogs: builder.query({
      query: (limit = 50) => ({
        url: "/admin/dashboard-design/audit-logs",
        params: { limit },
      }),
      transformResponse: (res) => res?.data ?? [],
      providesTags: ["DesignAuditLogs"],
    }),
  }),
});

export const {
  useGetActiveDashboardDesignQuery,
  useGetDesignOverviewQuery,
  useGetDesignRegistryQuery,
  useListDashboardTemplatesQuery,
  useGetDashboardTemplateByIdQuery,
  useCreateDashboardTemplateMutation,
  useUpdateDashboardTemplateMutation,
  useDuplicateDashboardTemplateMutation,
  useToggleDashboardTemplateStatusMutation,
  useDeleteDashboardTemplateMutation,
  useRestoreTemplateDefaultMutation,
  useGetTemplateVersionsQuery,
  useRestoreTemplateVersionMutation,
  useListRoleAssignmentsQuery,
  useAssignTemplateToRoleMutation,
  useRestoreRoleDefaultMutation,
  useRegisterCustomRoleMutation,
  useGetDesignAuditLogsQuery,
} = dashboardDesignApi;
