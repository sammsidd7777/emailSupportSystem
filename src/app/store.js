import { combineReducers, configureStore } from "@reduxjs/toolkit";

import { authApi } from "../services/RTK/authApi";
import { userApi } from "../services/RTK/userApi";
import { agentApi } from "../services/RTK/agentApi";
import { adminApi } from "../services/RTK/adminApi";
import { ticketApi } from "../services/RTK/ticketApi";
import { messageApi } from "../services/RTK/messageApi";
import { themeApi } from "../services/RTK/themeApi";
import { dashboardDesignApi } from "../services/RTK/dashboardDesignApi";
import { impersonationApi } from "../services/RTK/impersonationApi";
import { internalChatApi } from "../services/RTK/internalChatApi";
import { attendanceApi } from "../services/RTK/attendanceApi";
import { ticketTransferApi } from "../services/RTK/ticketTransferApi";

import authReducer from "../services/authSlice";

const appReducer = combineReducers({
  [authApi.reducerPath]: authApi.reducer,
  [userApi.reducerPath]: userApi.reducer,
  [agentApi.reducerPath]: agentApi.reducer,
  [adminApi.reducerPath]: adminApi.reducer,
  [ticketApi.reducerPath]: ticketApi.reducer,
  [messageApi.reducerPath]: messageApi.reducer,
  [themeApi.reducerPath]: themeApi.reducer,
  [dashboardDesignApi.reducerPath]: dashboardDesignApi.reducer,
  [impersonationApi.reducerPath]: impersonationApi.reducer,
  [internalChatApi.reducerPath]: internalChatApi.reducer,
  [attendanceApi.reducerPath]: attendanceApi.reducer,
  [ticketTransferApi.reducerPath]: ticketTransferApi.reducer,

  auth: authReducer,
});

const rootReducer = (state, action) => {
  if (
    action.type === "auth/logoutSuccess" ||
    action.type === "auth/loginSuccess"
  ) {
    // Reset all user-scoped RTK Query caches while preserving app-level themeApi and dashboardDesignApi
    const preservedState = state
      ? {
          [themeApi.reducerPath]: state[themeApi.reducerPath],
          [dashboardDesignApi.reducerPath]: state[dashboardDesignApi.reducerPath],
          auth: state.auth,
        }
      : undefined;
    return appReducer(preservedState, action);
  }
  return appReducer(state, action);
};

export const store = configureStore({
  reducer: rootReducer,

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      userApi.middleware,
      agentApi.middleware,
      adminApi.middleware,
      ticketApi.middleware,
      messageApi.middleware,
      themeApi.middleware,
      dashboardDesignApi.middleware,
      impersonationApi.middleware,
      internalChatApi.middleware,
      attendanceApi.middleware,
      ticketTransferApi.middleware
    ),
});
