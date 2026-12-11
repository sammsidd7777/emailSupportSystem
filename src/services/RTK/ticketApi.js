
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "../api";

export const ticketApi = createApi({
  reducerPath: "ticketApi",

  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    credentials: "include",
  }),

  tagTypes: ["Tickets"],

  endpoints: (builder) => ({
    createTicket: builder.mutation({
      query: (ticketData) => ({
        url: "/tickets",
        method: "POST",
        body: ticketData,
      }),
      invalidatesTags: ["Tickets"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch({
            type: "adminApi/invalidateTags",
            payload: ["AdminTickets", "AdminDashboard"],
          });
          dispatch({
            type: "agentApi/invalidateTags",
            payload: ["AgentUnassignedTickets"],
          });
        } catch {
          /* ignore */
        }
      },
    }),

    getMyTickets: builder.query({
      query: () => "/tickets/my-tickets",
      method:"GET",
      providesTags: ["Tickets"],
    }),
      allTickets: builder.query({
      query: () => "/tickets/all-tickets",
      method:"GET",
      providesTags: ["Tickets"],
    }),

    getTicketById: builder.query({
      query: (id) => `/tickets/${id}`,
      providesTags: ["Tickets"],
    }),

    assignTicket: builder.mutation({
      query: ({ ticketId, agentId }) => ({
        url: `/tickets/${ticketId}/assign`,
        method: "PATCH",
        body: { agentId },
      }),
      invalidatesTags: ["Tickets"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch({
            type: "adminApi/invalidateTags",
            payload: ["AdminTickets", "AdminDashboard"],
          });
          dispatch({
            type: "agentApi/invalidateTags",
            payload: ["AgentTickets", "AgentUnassignedTickets"],
          });
        } catch {
          /* ignore */
        }
      },
    }),

    unassignTicket: builder.query({
      query: (id) => `/tickets/${id}/unassign`,
    }),

    assignTicketList: builder.query({
      query: () => "/tickets/all-tickets",
      providesTags: ["Tickets"],
    }),

    unassignTicketList: builder.query({
      query: () => "/tickets/unassigned-tickets",
      providesTags: ["Tickets"],
    }),

    bulkAssignTickets: builder.mutation({
      query: ({ ticketIds, agentId }) => ({
        url: "/admin/tickets/bulk-assign",
        method: "PUT",
        body: { ticketIds, agentId },
      }),
      invalidatesTags: ["Tickets"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch({
            type: "adminApi/invalidateTags",
            payload: ["AdminTickets", "AdminDashboard"],
          });
          dispatch({
            type: "agentApi/invalidateTags",
            payload: ["AgentTickets", "AgentUnassignedTickets"],
          });
        } catch {
          /* ignore */
        }
      },
    }),

    autoAssignTickets: builder.mutation({
      query: () => ({
        url: "/admin/tickets/auto-assign",
        method: "PUT",
      }),
      invalidatesTags: ["Tickets"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch({
            type: "adminApi/invalidateTags",
            payload: ["AdminTickets", "AdminDashboard"],
          });
          dispatch({
            type: "agentApi/invalidateTags",
            payload: ["AgentTickets", "AgentUnassignedTickets"],
          });
        } catch {
          /* ignore */
        }
      },
    }),

  }),
});

  
  

export const {
  useCreateTicketMutation,
  useGetMyTicketsQuery,
  useGetTicketByIdQuery,
  useAllTicketsQuery,
  useAssignTicketListQuery,
  useUnassignTicketListQuery,
  useAssignTicketQuery,
  useUnassignTicketQuery,
  useBulkAssignTicketsMutation,
  useAutoAssignTicketsMutation
} = ticketApi;
