import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  selectIsBootstrapping,
  selectIsImpersonating,
} from "../services/authSlice";

const getRole = (user) =>
  String(user?.role || user?.Role || "").toLowerCase();

const getDashboard = (role) => {
  if (role === "admin") return "/admin/dashboard";
  if (role === "supportagent" || role === "support_agent") {
    return "/agent/dashboard";
  }
  return "/user/dashboard";
};

function ProtectedRoute({ allowedRoles, children, blockDuringImpersonation = false }) {
  const { user, isAuthenticated, isLoading } = useSelector(
    (state) => state.auth
  );
  const isBootstrapping = useSelector(selectIsBootstrapping);
  const isImpersonating = useSelector(selectIsImpersonating);

  const location = useLocation();
  const role = getRole(user);

  if (isLoading || isBootstrapping) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-sm text-neutral-500">Checking authentication...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/auth"
        replace
        state={{ from: location }}
      />
    );
  }

  if (blockDuringImpersonation && isImpersonating) {
    return <Navigate to="/agent/dashboard" replace />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to={getDashboard(role)} replace />;
  }

  return children;
}

export function UserProtectRoute({ children }) {
  return (
    <ProtectedRoute allowedRoles={["customer"]}>
      {children}
    </ProtectedRoute>
  );
}

export function AgentProtectRoute({ children }) {
  return (
    <ProtectedRoute
      allowedRoles={["supportagent", "support_agent"]}
    >
      {children}
    </ProtectedRoute>
  );
}

export function AdminProtectRoute({ children }) {
  return (
    <ProtectedRoute allowedRoles={["admin"]} blockDuringImpersonation>
      {children}
    </ProtectedRoute>
  );
}
