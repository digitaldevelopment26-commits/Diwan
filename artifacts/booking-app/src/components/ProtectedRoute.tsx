import { useEffect, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";

interface Props {
  children: ReactNode;
  roles?: string[];
  redirectTo?: string;
}

export default function ProtectedRoute({ children, roles, redirectTo = "/login" }: Props) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate(redirectTo); return; }
    if (roles && !roles.includes(user.role)) { navigate("/"); return; }
  }, [user, loading, roles, redirectTo, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#C9774E", borderTopColor: "transparent" }} />
      </div>
    );
  }

  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;

  return <>{children}</>;
}
