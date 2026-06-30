import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api";

export interface AuthUser {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: "customer" | "owner" | "super_admin";
  status: string;
  avatarUrl?: string | null;
}

interface SendOtpResult { devOtp?: string; channel?: string }

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  sendOtp: (phone: string, name?: string, role?: string, channel?: "whatsapp" | "sms") => Promise<SendOtpResult>;
  verifyOtp: (phone: string, otp: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refetch: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = async () => {
    try {
      const me = await apiFetch<AuthUser>("/auth/me");
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMe(); }, []);

  const sendOtp = async (
    phone: string,
    name?: string,
    role?: string,
    channel: "whatsapp" | "sms" = "whatsapp",
  ): Promise<SendOtpResult> => {
    return apiFetch<SendOtpResult>("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ phone, name, role, channel }),
    });
  };

  const verifyOtp = async (phone: string, otp: string): Promise<AuthUser> => {
    const u = await apiFetch<AuthUser>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ phone, otp }),
    });
    setUser(u);
    return u;
  };

  const logout = async () => {
    await apiFetch("/auth/logout", { method: "POST" });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, sendOtp, verifyOtp, logout, refetch: fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
