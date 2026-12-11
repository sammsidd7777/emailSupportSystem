import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

/**
 * Theme settings.
 *  - getTheme:    public read. Every visitor and role needs the palette.
 *  - updateTheme: Admin only. The backend enforces the admin role; the
 *                 frontend route guard is a convenience, not a security boundary.
 */
export const themeApi = createApi({
  reducerPath: "themeApi",

  baseQuery: fetchBaseQuery({
    baseUrl: "https://email-support-system-spi.vercel.app/api",
    credentials: "include", // the backend authenticates with the HTTP-only "token" cookie
  }),

  tagTypes: ["Theme"],

  endpoints: (builder) => ({
    getTheme: builder.query({
      query: () => "/theme",
      transformResponse: (response) => response?.theme ?? response,
      providesTags: ["Theme"],
    }),

    updateTheme: builder.mutation({
      // Send only the writable fields. The server rejects read-only metadata
      // such as updatedAt and updatedBy, which come back in GET responses.
      query: ({ mode, roles }) => ({
        url: "/admin/theme",
        method: "PUT",
        body: { mode, roles },
      }),
      transformResponse: (response) => response?.theme ?? response,
      invalidatesTags: ["Theme"],
    }),
  }),
});

export const { useGetThemeQuery, useUpdateThemeMutation } = themeApi;
