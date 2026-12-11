
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "../api";

export const agentApi = createApi({
  reducerPath: "agentApi",

  baseQuery: fetchBaseQuery({
    baseUrl: `${API_URL}/agent`,
    credentials: "include",

    prepareHeaders: (headers) => {
      // Use this if your JWT is stored in localStorage.
      const token = localStorage.getItem("token");

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      return headers;
    },
  }),

  tagTypes: ["AgentTickets", "AgentUnassignedTickets", "AgentProfile"],

  endpoints: (builder) => ({
    // Get logged-in agent's assigned tickets
    getMyAssignedTickets: builder.query({
      query: () => "/tickets",
      providesTags: ["AgentTickets"],
    }),

    // Get details of one assigned ticket
    getAgentTicketById: builder.query({
      query: (ticketId) => `/tickets/${ticketId}`,
      providesTags: (result, error, ticketId) => [
        { type: "AgentTickets", id: ticketId },
      ],
    }),

    // Reply to a ticket
    replyToTicket: builder.mutation({
      query: ({ ticketId, message }) => ({
        url: `/tickets/${ticketId}/reply`,
        method: "POST",
        body: { message },
      }),
      invalidatesTags: (result, error, { ticketId }) => [
        { type: "AgentTickets", id: ticketId },
        "AgentTickets",
      ],
    }),

    // Update ticket status
    updateTicketStatus: builder.mutation({
      query: ({ ticketId, status }) => ({
        url: `/tickets/${ticketId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (result, error, { ticketId }) => [
        { type: "AgentTickets", id: ticketId },
        "AgentTickets",
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch({ type: "ticketApi/invalidateTags", payload: ["Tickets"] });
          dispatch({
            type: "adminApi/invalidateTags",
            payload: ["AdminTickets", "AdminDashboard"],
          });
        } catch {
          /* ignore */
        }
      },
    }),

    // Get logged-in agent profile
    getAgentProfile: builder.query({
      query: () => "/profile",
      providesTags: ["AgentProfile"],
    }),

    getUnassignedTickets: builder.query({
      query: () => "/tickets/unassigned",
      providesTags: ["AgentUnassignedTickets"],
    }),

    assignTicketToMe: builder.mutation({
      query: (ticketId) => ({
        url: `/tickets/${ticketId}/assign`,
        method: "PATCH",
      }),
      invalidatesTags: ["AgentTickets", "AgentUnassignedTickets"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch({ type: "ticketApi/invalidateTags", payload: ["Tickets"] });
          dispatch({
            type: "adminApi/invalidateTags",
            payload: ["AdminTickets", "AdminDashboard"],
          });
        } catch {
          /* ignore */
        }
      },
    }),


  }),
});

export const {
  useAssignTicketToMeMutation,
  useGetUnassignedTicketsQuery,
  useGetMyAssignedTicketsQuery,
  useGetAgentTicketByIdQuery,
  useReplyToTicketMutation,
  useUpdateTicketStatusMutation,
  useGetAgentProfileQuery,
} = agentApi;
