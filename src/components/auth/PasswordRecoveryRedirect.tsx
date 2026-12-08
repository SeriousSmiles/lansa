import { Navigate, useLocation } from "react-router-dom";
import { useUnifiedAuth } from "@/contexts/UnifiedAuthProvider";

export function PasswordRecoveryRedirect() {
  const { isPasswordRecovery } = useUnifiedAuth();
  const { pathname, search, hash } = useLocation();
  return isPasswordRecovery && pathname !== "/reset-password"
    ? <Navigate to={`/reset-password${search}${hash}`} replace />
    : null;
}