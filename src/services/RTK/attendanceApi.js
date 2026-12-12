import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_URL } from "../api";
import { adminApi } from "./adminApi";

export const attendanceApi = createApi({
  reducerPath: "attendanceApi",

  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    credentials: "include",
  }),

  tagTypes: [
    "MyAttendance",
    "AdminAttendanceOverview",
    "AdminAttendanceHistory",
    "AttendanceSettings",
  ],

  endpoints: (builder) => ({
    getMyAttendance: builder.query({
      query: () => "/attendance/me",
      providesTags: ["MyAttendance"],
    }),

    checkInWithPhoto: builder.mutation({
      query: (body) => ({
        url: "/attendance/check-in",
        method: "POST",
        body,
      }),
      invalidatesTags: ["MyAttendance", "AdminAttendanceOverview", "AdminAttendanceHistory"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(adminApi.util.invalidateTags(["AgentList"]));
        } catch {
          /* ignore */
        }
      },
    }),

    startBreak: builder.mutation({
      query: (body = {}) => ({
        url: "/attendance/break/start",
        method: "POST",
        body,
      }),
      invalidatesTags: ["MyAttendance", "AdminAttendanceOverview", "AdminAttendanceHistory"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(adminApi.util.invalidateTags(["AgentList"]));
        } catch {
          /* ignore */
        }
      },
    }),

    endBreak: builder.mutation({
      query: () => ({
        url: "/attendance/break/end",
        method: "POST",
      }),
      invalidatesTags: ["MyAttendance", "AdminAttendanceOverview", "AdminAttendanceHistory"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(adminApi.util.invalidateTags(["AgentList"]));
        } catch {
          /* ignore */
        }
      },
    }),

    checkOutWithPhoto: builder.mutation({
      query: (body) => ({
        url: "/attendance/check-out",
        method: "POST",
        body,
      }),
      invalidatesTags: ["MyAttendance", "AdminAttendanceOverview", "AdminAttendanceHistory"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(adminApi.util.invalidateTags(["AgentList"]));
        } catch {
          /* ignore */
        }
      },
    }),

    getAdminAttendanceOverview: builder.query({
      query: (date) => ({
        url: "/attendance/admin/overview",
        params: date ? { date } : undefined,
      }),
      providesTags: ["AdminAttendanceOverview"],
    }),

    getAdminAttendanceHistory: builder.query({
      query: ({ agentId, date } = {}) => ({
        url: "/attendance/admin/history",
        params: {
          ...(agentId ? { agentId } : {}),
          ...(date ? { date } : {}),
        },
      }),
      providesTags: ["AdminAttendanceHistory"],
    }),

    getAttendanceSettings: builder.query({
      query: () => "/attendance/admin/settings",
      providesTags: ["AttendanceSettings"],
    }),

    updateAttendanceSettings: builder.mutation({
      query: (body) => ({
        url: "/attendance/admin/settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: [
        "AttendanceSettings",
        "AdminAttendanceOverview",
        "MyAttendance",
      ],
    }),

    triggerPhotoCleanup: builder.mutation({
      query: () => ({
        url: "/attendance/admin/cleanup",
        method: "POST",
      }),
      invalidatesTags: ["AdminAttendanceOverview", "AdminAttendanceHistory"],
    }),
  }),
});

export const {
  useGetMyAttendanceQuery,
  useCheckInWithPhotoMutation,
  useStartBreakMutation,
  useEndBreakMutation,
  useCheckOutWithPhotoMutation,
  useGetAdminAttendanceOverviewQuery,
  useGetAdminAttendanceHistoryQuery,
  useGetAttendanceSettingsQuery,
  useUpdateAttendanceSettingsMutation,
  useTriggerPhotoCleanupMutation,
} = attendanceApi;
