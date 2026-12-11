import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsImpersonating,
  selectUserRole,
  syncSessionState,
  enterImpersonation,
  exitImpersonationSuccess,
  finishBootstrap,
} from "../../services/authSlice";
import {
  useGetImpersonationSessionQuery,
  useGetAdminImpersonationRequestsQuery,
  useActivateImpersonationSessionMutation,
} from "../../services/RTK/impersonationApi";
import { agentApi } from "../../services/RTK/agentApi";
import { adminApi } from "../../services/RTK/adminApi";
import { userApi } from "../../services/RTK/userApi";
import { ticketApi } from "../../services/RTK/ticketApi";

export default function ImpersonationManager() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isAuthenticated = useSelector(selectIsAuthenticated);
  const currentUser = useSelector(selectCurrentUser);
  const role = String(useSelector(selectUserRole) || "").toLowerCase();
  const isImpersonating = useSelector(selectIsImpersonating);

  const activatingIdsRef = useRef(new Set());
  const wasImpersonatingRef = useRef(isImpersonating);

  useEffect(() => {
    wasImpersonatingRef.current = isImpersonating;
  }, [isImpersonating]);

  // 1. Authoritative session rehydration + live impersonation watch (every 5s while impersonating)
  const {
    data: sessionData,
    error: sessionError,
    isFetching: isSessionFetching,
  } = useGetImpersonationSessionQuery(undefined, {
    skip: !isAuthenticated,
    pollingInterval: isImpersonating ? 5000 : 0,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      dispatch(finishBootstrap());
      return;
    }

    if (isSessionFetching) {
      return;
    }

    if (sessionError) {
      if (sessionError.status === 401) {
        dispatch(syncSessionState({ authenticated: false }));
      } else {
        dispatch(finishBootstrap());
      }
      return;
    }

    if (!sessionData) return;

    // Detect if impersonation ended externally (e.g. agent revoked or 15-min timeout)
    if (wasImpersonatingRef.current && !sessionData.isImpersonating) {
      dispatch(exitImpersonationSuccess(sessionData.user));
      dispatch(agentApi.util.resetApiState());
      dispatch(userApi.util.resetApiState());
      dispatch(ticketApi.util.resetApiState());
      toast.error(
        sessionData.message ||
          "Temporary agent access has ended. Restored Admin session."
      );
      navigate("/admin/dashboard", { replace: true });
      return;
    }

    dispatch(syncSessionState(sessionData));
  }, [sessionData, sessionError, isSessionFetching, isAuthenticated, dispatch, navigate]);

  // 2. Admin auto-switch watcher: poll for approved requests when Admin is logged in normally
  const isNormalAdmin = isAuthenticated && role === "admin" && !isImpersonating;

  const { data: adminReqData } = useGetAdminImpersonationRequestsQuery(undefined, {
    skip: !isNormalAdmin,
    pollingInterval: 5000,
    skipPollingIfUnfocused: true,
  });

  const [activateSession] = useActivateImpersonationSessionMutation();

  useEffect(() => {
    if (!isNormalAdmin) return;
    const approved = adminReqData?.approvedRequest;
    if (!approved?._id) return;

    const reqId = String(approved._id);
    if (activatingIdsRef.current.has(reqId)) return;
    activatingIdsRef.current.add(reqId);

    activateSession(reqId)
      .unwrap()
      .then((res) => {
        dispatch(
          enterImpersonation({
            user: res.user,
            admin: res.admin || currentUser,
            session: res.session,
          })
        );
        dispatch(adminApi.util.resetApiState());
        dispatch(agentApi.util.resetApiState());
        dispatch(userApi.util.resetApiState());
        dispatch(ticketApi.util.resetApiState());
        toast.success(
          `${approved.AgentName} approved your request. Switched to Agent View.`
        );
        navigate("/agent/dashboard", { replace: true });
      })
      .catch((err) => {
        activatingIdsRef.current.delete(reqId);
        toast.error(
          err?.data?.message ||
            err?.message ||
            "Could not activate approved agent access."
        );
      });
  }, [
    adminReqData?.approvedRequest,
    isNormalAdmin,
    activateSession,
    dispatch,
    navigate,
    currentUser,
  ]);

  return null;
}
