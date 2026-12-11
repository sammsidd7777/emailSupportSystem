import { combineReducers, configureStore } from "@reduxjs/toolkit";

import { authApi } from "../services/RTK/authApi";
import { userApi } from "../services/RTK/userApi";
import { agentApi } from "../services/RTK/agentApi";
import { adminApi } from "../services/RTK/adminApi";
import { ticketApi } from "../services/RTK/ticketApi";
import { messageApi } from "../services/RTK/messageApi";
import { themeApi } from "../services/RTK/themeApi";
import { impersonationApi } from "../services/RTK/impersonationApi";

import authReducer from "../services/authSlice";

const appReducer = combineReducers({
  [authApi.reducerPath]: authApi.reducer,
  [userApi.reducerPath]: userApi.reducer,
  [agentApi.reducerPath]: agentApi.reducer,
  [adminApi.reducerPath]: adminApi.reducer,
  [ticketApi.reducerPath]: ticketApi.reducer,
  [messageApi.reducerPath]: messageApi.reducer,
  [themeApi.reducerPath]: themeApi.reducer,
  [impersonationApi.reducerPath]: impersonationApi.reducer,

  auth: authReducer,
});

const rootReducer = (state, action) => {
  if (
    action.type === "auth/logoutSuccess" ||
    action.type === "auth/loginSuccess"
  ) {
    // Reset all user-scoped RTK Query caches while preserving app-level themeApi
    const preservedState = state
      ? {
          [themeApi.reducerPath]: state[themeApi.reducerPath],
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
      impersonationApi.middleware
    ),
});
