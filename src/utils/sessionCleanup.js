import { authApi } from "../services/RTK/authApi";
import { userApi } from "../services/RTK/userApi";
import { agentApi } from "../services/RTK/agentApi";
import { adminApi } from "../services/RTK/adminApi";
import { ticketApi } from "../services/RTK/ticketApi";
import { messageApi } from "../services/RTK/messageApi";
import { impersonationApi } from "../services/RTK/impersonationApi";
import { internalChatApi } from "../services/RTK/internalChatApi";
import { attendanceApi } from "../services/RTK/attendanceApi";
import { ticketTransferApi } from "../services/RTK/ticketTransferApi";

export const USER_STORAGE_KEYS = [
  "user",
  "accessToken",
  "token",
  "refreshToken",
  "role",
  "permissions",
  "profile",
  "userProfile",
];

// Preserves app-level preferences such as bitmax:theme-cache and bitmax:sidebar-collapsed:*
export function clearUserSessionStorage() {
  if (typeof window === "undefined") return;

  for (const key of USER_STORAGE_KEYS) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore storage errors */
    }
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      /* ignore storage errors */
    }
  }

  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const k = window.sessionStorage.key(i);
      if (k && !k.startsWith("bitmax:sidebar-collapsed:") && k !== "bitmax:theme-cache") {
        window.sessionStorage.removeItem(k);
      }
    }
  } catch {
    /* ignore */
  }
}

export const USER_API_SLICES = [
  authApi,
  userApi,
  agentApi,
  adminApi,
  ticketApi,
  messageApi,
  impersonationApi,
  internalChatApi,
  attendanceApi,
  ticketTransferApi,
];

export function resetUserApiCaches(dispatch) {
  if (!dispatch) return;
  for (const apiSlice of USER_API_SLICES) {
    dispatch(apiSlice.util.resetApiState());
  }
}
