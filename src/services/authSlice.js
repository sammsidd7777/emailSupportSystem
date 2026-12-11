import { createSlice } from "@reduxjs/toolkit";
import { clearUserSessionStorage } from "../utils/sessionCleanup";

const STORAGE_KEY = "user";

const getSavedUser = () => {
  try {
    const user = localStorage.getItem(STORAGE_KEY);
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

const savedUser = getSavedUser();

const emptyImpersonation = {
  active: false,
  admin: null,
  agent: null,
  session: null,
};

const initialState = {
  user: savedUser,
  isAuthenticated: Boolean(savedUser),
  isBootstrapping: Boolean(savedUser),
  impersonation: emptyImpersonation,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    loginSuccess: (state, action) => {
      clearUserSessionStorage();
      state.user = action.payload;
      state.isAuthenticated = true;
      state.isBootstrapping = false;
      state.impersonation = emptyImpersonation;

      localStorage.setItem(STORAGE_KEY, JSON.stringify(action.payload));
    },

    enterImpersonation: (state, action) => {
      const { user, admin, session } = action.payload;
      state.user = user;
      state.isAuthenticated = true;
      state.isBootstrapping = false;
      state.impersonation = {
        active: true,
        admin,
        agent: user,
        session,
      };
      if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      }
    },

    exitImpersonationSuccess: (state, action) => {
      const adminUser = action.payload || state.impersonation?.admin || null;
      state.user = adminUser;
      state.isAuthenticated = Boolean(adminUser);
      state.isBootstrapping = false;
      state.impersonation = emptyImpersonation;

      if (adminUser) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(adminUser));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    },

    syncSessionState: (state, action) => {
      const { authenticated, isImpersonating, user, admin, session } =
        action.payload || {};

      state.isBootstrapping = false;

      if (!authenticated || !user) {
        state.user = null;
        state.isAuthenticated = false;
        state.impersonation = emptyImpersonation;
        localStorage.removeItem(STORAGE_KEY);
        return;
      }

      state.user = user;
      state.isAuthenticated = true;
      state.impersonation = isImpersonating
        ? {
            active: true,
            admin,
            agent: user,
            session,
          }
        : emptyImpersonation;

      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    },

    finishBootstrap: (state) => {
      state.isBootstrapping = false;
    },

    logoutSuccess: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.isBootstrapping = false;
      state.impersonation = emptyImpersonation;

      clearUserSessionStorage();
    },
  },
});

export const {
  loginSuccess,
  enterImpersonation,
  exitImpersonationSuccess,
  syncSessionState,
  finishBootstrap,
  logoutSuccess,
} = authSlice.actions;

export default authSlice.reducer;

export const selectCurrentUser = (state) => state.auth.user;

export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;

export const selectUserRole = (state) =>
  state.auth.user?.role || state.auth.user?.Role || null;

export const selectImpersonation = (state) => state.auth.impersonation;

export const selectIsImpersonating = (state) =>
  Boolean(state.auth.impersonation?.active);

export const selectIsBootstrapping = (state) =>
  Boolean(state.auth.isBootstrapping);
