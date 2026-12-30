import { Navigate, useLocation } from "react-router";
import { useSessionState } from "@/lib/auth/session";

export const IndexRedirect = () => {
  const { search } = useLocation();
  const { status } = useSessionState();

  return <Navigate to={status === "authenticated" ? "/dashboard" : `/peaks${search}`} replace />;
};
