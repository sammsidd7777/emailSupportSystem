import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "../api";

export const internalChatApi = createApi({
  reducerPath: "internalChatApi",

  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    credentials: "include",
  }),

  tagTypes: [
    "ChatConversations",
    "ChatConversationDetails",
    "ChatMessages",
    "ChatInvitations",
    "OnlineAgents",
    "TicketCollaboration",
    "CallHistory",
    "AdminGroups",
    "AdminGroupDetails",
    "AdminGroupMessages",
    "AdminGroupLogs",
  ],

  endpoints: (builder) => ({
    // Agent discovery & presence
    searchChatAgents: builder.query({
      query: (q = "") => ({
        url: "/internal-chat/agents/search",
        params: q ? { q } : undefined,
      }),
      providesTags: ["OnlineAgents"],
    }),

    getOnlineAgents: builder.query({
      query: () => "/internal-chat/agents/online",
      providesTags: ["OnlineAgents"],
    }),

    // Conversations & Groups
    getMyConversations: builder.query({
      query: (type) => ({
        url: "/internal-chat/conversations",
        params: type ? { type } : undefined,
      }),
      providesTags: ["ChatConversations"],
    }),

    getConversationDetails: builder.query({
      query: (conversationId) => `/internal-chat/conversations/${conversationId}`,
      providesTags: (_res, _err, id) => [{ type: "ChatConversationDetails", id }],
    }),

    startPrivateChat: builder.mutation({
      query: (body) => ({
        url: "/internal-chat/conversations/private",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ChatConversations", "ChatInvitations"],
    }),

    createPrivateInvitation: builder.mutation({
      query: (body) => ({
        url: "/internal-chat/invitations/private",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ChatInvitations", "ChatConversations"],
    }),

    createGroupConversation: builder.mutation({
      query: (body) => ({
        url: "/internal-chat/groups",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ChatConversations", "ChatInvitations", "AdminGroups"],
    }),

    updateGroupDetails: builder.mutation({
      query: ({ conversationId, ...body }) => ({
        url: `/internal-chat/groups/${conversationId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_res, _err, { conversationId }) => [
        "ChatConversations",
        { type: "ChatConversationDetails", id: conversationId },
        "AdminGroups",
      ],
    }),

    addGroupMembers: builder.mutation({
      query: ({ conversationId, ...body }) => ({
        url: `/internal-chat/groups/${conversationId}/members`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { conversationId }) => [
        "ChatInvitations",
        { type: "ChatConversationDetails", id: conversationId },
        "AdminGroups",
      ],
    }),

    removeGroupMember: builder.mutation({
      query: ({ conversationId, memberId }) => ({
        url: `/internal-chat/groups/${conversationId}/members/${memberId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { conversationId }) => [
        "ChatConversations",
        { type: "ChatConversationDetails", id: conversationId },
        { type: "ChatMessages", id: conversationId },
        "AdminGroups",
      ],
    }),

    leaveGroup: builder.mutation({
      query: (conversationId) => ({
        url: `/internal-chat/groups/${conversationId}/leave`,
        method: "POST",
      }),
      invalidatesTags: ["ChatConversations", "AdminGroups"],
    }),

    // Invitations
    getPendingInvitations: builder.query({
      query: () => "/internal-chat/invitations",
      providesTags: ["ChatInvitations"],
    }),

    acceptChatInvitation: builder.mutation({
      query: (invitationId) => ({
        url: `/internal-chat/invitations/${invitationId}/accept`,
        method: "POST",
      }),
      invalidatesTags: [
        "ChatInvitations",
        "ChatConversations",
        "TicketCollaboration",
      ],
    }),

    rejectChatInvitation: builder.mutation({
      query: (invitationId) => ({
        url: `/internal-chat/invitations/${invitationId}/reject`,
        method: "POST",
      }),
      invalidatesTags: ["ChatInvitations", "TicketCollaboration"],
    }),

    cancelChatInvitation: builder.mutation({
      query: (invitationId) => ({
        url: `/internal-chat/invitations/${invitationId}/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["ChatInvitations"],
    }),

    // Messages
    getConversationMessages: builder.query({
      query: ({ conversationId, before, limit = 100 }) => ({
        url: `/internal-chat/conversations/${conversationId}/messages`,
        params: { ...(before ? { before } : {}), limit },
      }),
      providesTags: (_res, _err, { conversationId }) => [
        { type: "ChatMessages", id: conversationId },
      ],
    }),

    sendChatMessage: builder.mutation({
      query: ({ conversationId, ...body }) => ({
        url: `/internal-chat/conversations/${conversationId}/messages`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { conversationId }) => [
        { type: "ChatMessages", id: conversationId },
        "ChatConversations",
      ],
    }),

    editChatMessage: builder.mutation({
      query: ({ messageId, content }) => ({
        url: `/internal-chat/messages/${messageId}`,
        method: "PATCH",
        body: { content },
      }),
      invalidatesTags: ["ChatMessages", "ChatConversations"],
    }),

    deleteChatMessage: builder.mutation({
      query: (messageId) => ({
        url: `/internal-chat/messages/${messageId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["ChatMessages", "ChatConversations"],
    }),

    markConversationRead: builder.mutation({
      query: (conversationId) => ({
        url: `/internal-chat/conversations/${conversationId}/read`,
        method: "POST",
      }),
      invalidatesTags: ["ChatConversations"],
    }),

    // Ticket Collaboration
    createTicketCollaboration: builder.mutation({
      query: (body) => ({
        url: "/internal-chat/ticket-collaboration",
        method: "POST",
        body,
      }),
      invalidatesTags: [
        "TicketCollaboration",
        "ChatConversations",
        "ChatInvitations",
        "AdminGroups",
      ],
    }),

    getTicketCollaboration: builder.query({
      query: (ticketId) => `/internal-chat/ticket-collaboration/${ticketId}`,
      providesTags: (_res, _err, ticketId) => [
        { type: "TicketCollaboration", id: ticketId },
      ],
    }),

    // Calls
    initiateCall: builder.mutation({
      query: (body) => ({
        url: "/internal-chat/calls",
        method: "POST",
        body,
      }),
      invalidatesTags: ["CallHistory"],
    }),

    getCallSession: builder.query({
      query: (callId) => `/internal-chat/calls/${callId}`,
    }),

    endCallSession: builder.mutation({
      query: ({ callId, reason }) => ({
        url: `/internal-chat/calls/${callId}/end`,
        method: "POST",
        body: { reason },
      }),
      invalidatesTags: ["CallHistory"],
    }),

    getCallHistory: builder.query({
      query: () => "/internal-chat/calls",
      providesTags: ["CallHistory"],
    }),

    // ---------------- Admin Group Monitoring Endpoints ----------------
    getAdminMonitoredGroups: builder.query({
      query: ({ q = "", type = "" } = {}) => ({
        url: "/admin/internal-comms/groups",
        params: { ...(q ? { q } : {}), ...(type ? { type } : {}) },
      }),
      providesTags: ["AdminGroups"],
    }),

    getAdminMonitoredGroupDetails: builder.query({
      query: (conversationId) => `/admin/internal-comms/groups/${conversationId}`,
      providesTags: (_res, _err, id) => [{ type: "AdminGroupDetails", id }],
    }),

    getAdminMonitoredGroupMessages: builder.query({
      query: ({ conversationId, q = "" }) => ({
        url: `/admin/internal-comms/groups/${conversationId}/messages`,
        params: q ? { q } : undefined,
      }),
      providesTags: (_res, _err, { conversationId }) => [
        { type: "AdminGroupMessages", id: conversationId },
      ],
    }),

    searchAdminMonitoredMessages: builder.query({
      query: (q = "") => ({
        url: "/admin/internal-comms/messages/search",
        params: q ? { q } : undefined,
      }),
    }),

    getAdminGroupActivityLogs: builder.query({
      query: ({ conversationId = "", actionType = "" } = {}) => ({
        url: "/admin/internal-comms/activity-logs",
        params: {
          ...(conversationId ? { conversationId } : {}),
          ...(actionType ? { actionType } : {}),
        },
      }),
      providesTags: ["AdminGroupLogs"],
    }),
  }),
});

export const {
  useSearchChatAgentsQuery,
  useGetOnlineAgentsQuery,
  useGetMyConversationsQuery,
  useGetConversationDetailsQuery,
  useStartPrivateChatMutation,
  useCreatePrivateInvitationMutation,
  useCreateGroupConversationMutation,
  useUpdateGroupDetailsMutation,
  useAddGroupMembersMutation,
  useRemoveGroupMemberMutation,
  useLeaveGroupMutation,
  useGetPendingInvitationsQuery,
  useAcceptChatInvitationMutation,
  useRejectChatInvitationMutation,
  useCancelChatInvitationMutation,
  useGetConversationMessagesQuery,
  useSendChatMessageMutation,
  useEditChatMessageMutation,
  useDeleteChatMessageMutation,
  useMarkConversationReadMutation,
  useCreateTicketCollaborationMutation,
  useGetTicketCollaborationQuery,
  useInitiateCallMutation,
  useGetCallSessionQuery,
  useEndCallSessionMutation,
  useGetCallHistoryQuery,
  useGetAdminMonitoredGroupsQuery,
  useGetAdminMonitoredGroupDetailsQuery,
  useGetAdminMonitoredGroupMessagesQuery,
  useSearchAdminMonitoredMessagesQuery,
  useGetAdminGroupActivityLogsQuery,
} = internalChatApi;
