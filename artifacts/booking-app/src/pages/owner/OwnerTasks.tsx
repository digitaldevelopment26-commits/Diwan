import { useCallback, useEffect, useState } from "react";
import { Plus, ClipboardCheck, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { Button } from "@/components/ui/button";
import { ownerFieldClass } from "@/lib/ownerFormStyles";

type Task = {
  id: number;
  title: string;
  taskType: string;
  dueDate: string | null;
  priority: string;
  status: string;
  assignedTo: string | null;
  notes: string | null;
  propertyId: number | null;
  bookingId: number | null;
  propertyName: string | null;
};

type TasksPayload = {
  tasks: Task[];
  stats: { total: number; todo: number; inProgress: number; done: number; dueToday: number };
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  todo: <Circle className="w-4 h-4" />,
  in_progress: <Loader2 className="w-4 h-4" />,
  done: <CheckCircle2 className="w-4 h-4" />,
  cancelled: <Circle className="w-4 h-4 opacity-40" />,
};

const PRIORITY_COLOR: Record<string, string> = {
  high: "#991b1b",
  medium: "#854d0e",
  low: "#1e40af",
};

const STATUSES = ["all", "todo", "in_progress", "done", "cancelled"] as const;
const TYPES = ["cleaning", "maintenance", "check_in", "check_out", "restocking", "photo_update", "listing_update", "admin_request"] as const;

export default function OwnerTasks() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<TasksPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    taskType: "cleaning",
    dueDate: "",
    priority: "medium",
    assignedTo: "",
    notes: "",
  });

  const load = useCallback(() => {
    setLoading(true);
    const q = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    apiFetch<TasksPayload>(`/owner/tasks${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const createTask = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await apiFetch("/owner/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: form.title,
          taskType: form.taskType,
          dueDate: form.dueDate || null,
          priority: form.priority,
          assignedTo: form.assignedTo || null,
          notes: form.notes || null,
        }),
      });
      setShowForm(false);
      setForm({ title: "", taskType: "cleaning", dueDate: "", priority: "medium", assignedTo: "", notes: "" });
      load();
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    await apiFetch(`/owner/tasks/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  };

  const s = data?.stats;

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_tasks_title")}
        subtitle={t("owner_mod_tasks_desc")}
        actions={
          <Button size="sm" className="rounded-xl" onClick={() => setShowForm(true)}>
            <Plus className="w-3.5 h-3.5 me-1" />{t("owner_mod_tasks_cta")}
          </Button>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {s && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminKpiCard label={t("owner_task_total")} value={s.total} icon={<ClipboardCheck className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_task_todo")} value={s.todo} icon={<Circle className="w-4 h-4" />} status={s.todo > 0 ? "warning" : "good"} />
            <AdminKpiCard label={t("owner_task_in_progress")} value={s.inProgress} icon={<Loader2 className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_task_due_today")} value={s.dueToday} icon={<ClipboardCheck className="w-4 h-4" />} status={s.dueToday > 0 ? "warning" : "good"} />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {STATUSES.map((st) => (
            <button key={st} type="button" onClick={() => setStatusFilter(st)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{ background: statusFilter === st ? "#C9774E" : "var(--surface)", color: statusFilter === st ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {st === "all" ? t("filter_all") : t(`owner_task_status_${st}` as Parameters<typeof tr>[0])}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</p>
        ) : (
          <div className="space-y-3">
            {(data?.tasks ?? []).map((task) => (
              <div key={task.id} className="rounded-2xl p-4 flex flex-wrap gap-4 items-start justify-between"
                style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex gap-3 flex-1 min-w-0">
                  <span style={{ color: "#C9774E" }}>{STATUS_ICON[task.status] ?? STATUS_ICON.todo}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-sm" style={{ color: "var(--ink)" }}>{task.title}</p>
                    <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
                      {t(`owner_task_type_${task.taskType}` as Parameters<typeof tr>[0])}
                      {task.propertyName ? ` · ${task.propertyName}` : ""}
                      {task.dueDate ? ` · ${task.dueDate}` : ""}
                    </p>
                    {task.notes && <p className="text-xs mt-1 line-clamp-2" style={{ color: "var(--ink-soft)" }}>{task.notes}</p>}
                    {task.assignedTo && (
                      <p className="text-[10px] mt-1 font-semibold" style={{ color: "var(--ink-soft)" }}>{t("owner_task_assigned")}: {task.assignedTo}</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ color: PRIORITY_COLOR[task.priority] ?? "#374151", background: "rgba(var(--ink-rgb),0.06)" }}>
                    {t(`owner_task_priority_${task.priority}` as Parameters<typeof tr>[0])}
                  </span>
                  {task.status !== "done" && task.status !== "cancelled" && (
                    <>
                      {task.status === "todo" && (
                        <button type="button" onClick={() => updateStatus(task.id, "in_progress")} className="text-xs font-bold px-2 py-1 rounded-lg" style={{ background: "#dbeafe", color: "#1e40af" }}>
                          {t("owner_task_start")}
                        </button>
                      )}
                      <button type="button" onClick={() => updateStatus(task.id, "done")} className="text-xs font-bold px-2 py-1 rounded-lg" style={{ background: "#dcfce7", color: "#166534" }}>
                        {t("owner_task_complete")}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
            {(data?.tasks.length ?? 0) === 0 && (
              <p className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("owner_task_none")}</p>
            )}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
          <div className="w-full max-w-md rounded-2xl p-5 max-h-[90vh] overflow-y-auto" style={{ background: "var(--surface)" }}>
            <h3 className="font-bold text-lg mb-4" style={{ color: "var(--ink)" }}>{t("owner_task_new")}</h3>
            <div className="space-y-3">
              <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder={t("owner_task_title_ph")}
                className="w-full rounded-xl px-3 py-2 text-sm border" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
              <select value={form.taskType} onChange={(e) => setForm((f) => ({ ...f, taskType: e.target.value }))}
                className={ownerFieldClass}>
                {TYPES.map((ty) => (
                  <option key={ty} value={ty}>{t(`owner_task_type_${ty}` as Parameters<typeof tr>[0])}</option>
                ))}
              </select>
              <input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="w-full rounded-xl px-3 py-2 text-sm border" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
              <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className={ownerFieldClass}>
                {(["low", "medium", "high"] as const).map((p) => (
                  <option key={p} value={p}>{t(`owner_task_priority_${p}`)}</option>
                ))}
              </select>
              <input value={form.assignedTo} onChange={(e) => setForm((f) => ({ ...f, assignedTo: e.target.value }))} placeholder={t("owner_task_assigned_ph")}
                className="w-full rounded-xl px-3 py-2 text-sm border" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
              <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={3} placeholder={t("owner_notes_placeholder")}
                className="w-full rounded-xl px-3 py-2 text-sm border resize-y" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
            </div>
            <div className="flex gap-2 mt-5">
              <Button className="rounded-xl flex-1" onClick={createTask} disabled={saving}>{t("owner_task_save")}</Button>
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>{t("admin_cancel")}</Button>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}
