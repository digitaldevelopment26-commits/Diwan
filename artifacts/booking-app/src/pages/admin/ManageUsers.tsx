import { useEffect, useState } from "react";
import { Search, UserCheck, UserX } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";

interface User {
  id: number; name: string; email: string; phone?: string | null; role: string;
  status: string; createdAt: string;
}

const ROLE_BADGE: Record<string, { bg: string; color: string }> = {
  customer:    { bg: "#dbeafe", color: "#1e40af" },
  owner:       { bg: "#f3e8ff", color: "#7e22ce" },
  super_admin: { bg: "#fef9c3", color: "#854d0e" },
};

type RoleLock = "customer" | "owner" | "super_admin";

export default function ManageUsers({
  roleLock,
  titleKey = "admin_manage_users",
}: {
  roleLock?: RoleLock;
  titleKey?: Parameters<typeof tr>[0];
}) {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | RoleLock>(roleLock ?? "all");

  useEffect(() => {
    apiFetch<User[]>("/admin/users").then(setUsers).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = users.filter(u => {
    const matchSearch = search === "" || u.name.toLowerCase().includes(search.toLowerCase()) || (u.email ?? "").toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const toggleStatus = async (user: User) => {
    const newStatus = user.status === "active" ? "inactive" : "active";
    await apiFetch(`/admin/users/${user.id}/status`, { method: "PATCH", body: JSON.stringify({ status: newStatus }) });
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, status: newStatus } : u));
  };

  const roleLabel = (role: string) => {
    if (role === "customer")    return t("admin_role_customer");
    if (role === "owner")       return t("admin_role_owner");
    if (role === "super_admin") return t("admin_role_super_admin");
    return role;
  };

  const statusLabel = (status: string) =>
    status === "active" ? t("admin_status_active") : t("admin_status_inactive");

  const filterLabels: Record<string, string> = {
    all: t("admin_all"),
    customer: t("admin_role_customer"),
    owner: t("admin_role_owner"),
    super_admin: t("admin_role_super_admin"),
  };

  const roleOptions = roleLock ? [roleLock] : (["all", "customer", "owner", "super_admin"] as const);

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow={t("admin_portal_pro")}
        title={t(titleKey)}
        subtitle={`${users.length} ${t("admin_reg_users")}`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border flex-1 min-w-48" style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: "var(--ink-soft)" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("admin_search_users")}
              className="flex-1 text-sm outline-none bg-transparent" style={{ color: "var(--ink)" }} />
          </div>
          {!roleLock && (
            <div className="flex gap-2 flex-wrap">
              {roleOptions.map((r) => (
                <button key={r} onClick={() => setRoleFilter(r)}
                  className="px-3 py-2 rounded-xl text-xs font-bold border transition-all"
                  style={{ background: roleFilter === r ? "#C9774E" : "var(--surface)", color: roleFilter === r ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                  {filterLabels[r]}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="text-center py-16 text-muted-foreground">{t("admin_loading")}</div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <table className="w-full">
              <thead>
                <tr style={{ background: "var(--surface-recessed)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  {[t("admin_col_user"), t("admin_col_email"), t("admin_col_role"), t("admin_col_status"), t("admin_col_joined"), t("admin_col_action")].map(h => (
                    <th key={h} className="text-start px-4 py-3 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--ink-soft)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((user, i) => {
                  const rb = ROLE_BADGE[user.role] ?? { bg: "#f3f4f6", color: "#374151" };
                  return (
                    <tr key={user.id} style={{ borderBottom: i < filtered.length - 1 ? "1px solid rgba(var(--ink-rgb),0.08)" : "none" }}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0" style={{ background: "#C9774E", color: "#1A140F" }}>
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{user.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>{user.email}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: rb.bg, color: rb.color }}>
                          {roleLabel(user.role)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: user.status === "active" ? "#dcfce7" : "#fee2e2", color: user.status === "active" ? "#166534" : "#991b1b" }}>
                          {statusLabel(user.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>
                        {new Date(user.createdAt).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB")}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleStatus(user)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                          style={{ background: user.status === "active" ? "#fee2e2" : "#dcfce7", color: user.status === "active" ? "#991b1b" : "#166534" }}>
                          {user.status === "active"
                            ? <><UserX className="w-3.5 h-3.5" /> {t("admin_deactivate")}</>
                            : <><UserCheck className="w-3.5 h-3.5" /> {t("admin_activate")}</>}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-8 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_no_users")}</div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
