import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "../api";

export const impersonationApi = createApi({
  reducerPath: "impersonationApi",

  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    credentials: "include",
  }),

  tagTypes: [
    "ImpersonationSession",
    "AdminImpersonationRequests",
    "AgentImpersonationRequests",
    "AuditLogs",
    "Notifications",
  ],

  endpoints: (builder) => ({
    getImpersonationSession: builder.query({
      query: () => "/impersonation/session",
      providesTags: ["ImpersonationSession"],
    }),

    requestAgentAccess: builder.mutation({
      query: (body) => ({
        url: "/impersonation/request",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminImpersonationRequests", "AuditLogs"],
    }),

    getAdminImpersonationRequests: builder.query({
      query: () => "/impersonation/admin/requests",
      providesTags: ["AdminImpersonationRequests"],
    }),

    cancelImpersonationRequest: builder.mutation({
      query: (requestId) => ({
        url: `/impersonation/requests/${requestId}/cancel`,
        method: "PATCH",
      }),
      invalidatesTags: ["AdminImpersonationRequests", "AuditLogs"],
    }),

    activateImpersonationSession: builder.mutation({
      query: (requestId) => ({
        url: `/impersonation/sessions/${requestId}/activate`,
        method: "POST",
      }),
      invalidatesTags: [
        "ImpersonationSession",
        "AdminImpersonationRequests",
        "AuditLogs",
        "Notifications",
      ],
    }),

    getAgentImpersonationRequests: builder.query({
      query: () => "/impersonation/agent/requests",
      providesTags: ["AgentImpersonationRequests"],
    }),

    respondToImpersonationRequest: builder.mutation({
      query: ({ requestId, action }) => ({
        url: `/impersonation/requests/${requestId}/respond`,
        method: "POST",
        body: { action },
      }),
      invalidatesTags: ["AgentImpersonationRequests", "Notifications"],
    }),

    revokeImpersonationSession: builder.mutation({
      query: (sessionId) => ({
        url: `/impersonation/sessions/${sessionId}/revoke`,
        method: "POST",
      }),
      invalidatesTags: ["AgentImpersonationRequests", "Notifications"],
    }),

    exitImpersonationSession: builder.mutation({
      query: () => ({
        url: "/impersonation/exit",
        method: "POST",
      }),
      invalidatesTags: [
        "ImpersonationSession",
        "AdminImpersonationRequests",
        "AuditLogs",
        "Notifications",
      ],
    }),

    getImpersonationAuditLogs: builder.query({
      query: (params) => ({
        url: "/impersonation/audit-logs",
        params,
      }),
      providesTags: ["AuditLogs"],
    }),

    getNotifications: builder.query({
      query: () => "/notifications",
      providesTags: ["Notifications"],
    }),

    markNotificationRead: builder.mutation({
      query: (id) => ({
        url: `/notifications/${id}/read`,
        method: "PATCH",
      }),
      invalidatesTags: ["Notifications"],
    }),

    markAllNotificationsRead: builder.mutation({
      query: () => ({
        url: "/notifications/read-all",
        method: "PATCH",
      }),
      invalidatesTags: ["Notifications"],
    }),
  }),
});

export const {
  useGetImpersonationSessionQuery,
  useLazyGetImpersonationSessionQuery,
  useRequestAgentAccessMutation,
  useGetAdminImpersonationRequestsQuery,
  useCancelImpersonationRequestMutation,
  useActivateImpersonationSessionMutation,
  useGetAgentImpersonationRequestsQuery,
  useRespondToImpersonationRequestMutation,
  useRevokeImpersonationSessionMutation,
  useExitImpersonationSessionMutation,
  useGetImpersonationAuditLogsQuery,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = impersonationApi;
