import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "../api";
import { agentApi } from "./agentApi";
import { adminApi } from "./adminApi";
import { ticketApi } from "./ticketApi";
import { impersonationApi } from "./impersonationApi";

function syncTicketStores(dispatch) {
  dispatch(agentApi.util.invalidateTags(["AgentTickets", "AgentUnassignedTickets"]));
  dispatch(adminApi.util.invalidateTags(["AdminTickets", "AdminDashboard"]));
  dispatch(ticketApi.util.invalidateTags(["Tickets"]));
  dispatch(impersonationApi.util.invalidateTags(["Notifications"]));
}

export const ticketTransferApi = createApi({
  reducerPath: "ticketTransferApi",

  baseQuery: fetchBaseQuery({
    baseUrl: `${API_URL}/ticket-transfers`,
    credentials: "include",
  }),

  tagTypes: ["EligibleAgents", "TicketHistory", "AgentBuckets", "AdminEscalations"],

  endpoints: (builder) => ({
    getEligibleTransferAgents: builder.query({
      query: () => "/eligible-agents",
      providesTags: ["EligibleAgents"],
    }),

    getTicketEscalationHistory: builder.query({
      query: (ticketId) => `/tickets/${ticketId}/history`,
      providesTags: (_res, _err, ticketId) => [{ type: "TicketHistory", id: ticketId }],
    }),

    transferTicketToAgent: builder.mutation({
      query: ({ ticketId, targetAgentId, reason, internalNote }) => ({
        url: `/tickets/${ticketId}/transfer`,
        method: "POST",
        body: { targetAgentId, reason, internalNote },
      }),
      invalidatesTags: (_res, _err, { ticketId }) => [
        { type: "TicketHistory", id: ticketId },
        "AgentBuckets",
        "AdminEscalations",
        "EligibleAgents",
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          syncTicketStores(dispatch);
        } catch {
          /* ignore */
        }
      },
    }),

    escalateTicketToAdmin: builder.mutation({
      query: ({ ticketId, reason, description, priorityLevel, internalNote }) => ({
        url: `/tickets/${ticketId}/escalate`,
        method: "POST",
        body: { reason, description, priorityLevel, internalNote },
      }),
      invalidatesTags: (_res, _err, { ticketId }) => [
        { type: "TicketHistory", id: ticketId },
        "AgentBuckets",
        "AdminEscalations",
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          syncTicketStores(dispatch);
        } catch {
          /* ignore */
        }
      },
    }),

    getAgentTicketBuckets: builder.query({
      query: () => "/agent/buckets",
      providesTags: ["AgentBuckets"],
    }),

    getAdminEscalations: builder.query({
      query: () => "/admin/escalations",
      providesTags: ["AdminEscalations"],
    }),

    returnTicketToAgent: builder.mutation({
      query: ({ ticketId, agentId, reason, internalNote }) => ({
        url: `/admin/tickets/${ticketId}/return`,
        method: "POST",
        body: { agentId, reason, internalNote },
      }),
      invalidatesTags: (_res, _err, { ticketId }) => [
        { type: "TicketHistory", id: ticketId },
        "AgentBuckets",
        "AdminEscalations",
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          syncTicketStores(dispatch);
        } catch {
          /* ignore */
        }
      },
    }),

    adminResolveEscalation: builder.mutation({
      query: ({ ticketId, status, reason, internalNote }) => ({
        url: `/admin/tickets/${ticketId}/resolve`,
        method: "POST",
        body: { status, reason, internalNote },
      }),
      invalidatesTags: (_res, _err, { ticketId }) => [
        { type: "TicketHistory", id: ticketId },
        "AgentBuckets",
        "AdminEscalations",
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          syncTicketStores(dispatch);
        } catch {
          /* ignore */
        }
      },
    }),
  }),
});

export const {
  useGetEligibleTransferAgentsQuery,
  useGetTicketEscalationHistoryQuery,
  useTransferTicketToAgentMutation,
  useEscalateTicketToAdminMutation,
  useGetAgentTicketBucketsQuery,
  useGetAdminEscalationsQuery,
  useReturnTicketToAgentMutation,
  useAdminResolveEscalationMutation,
} = ticketTransferApi;
