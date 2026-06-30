import { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { MessageSquare, Send, Flag, StickyNote, ChevronRight } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { Button } from "@/components/ui/button";
import { ownerFieldClass, ownerFieldTextareaClass } from "@/lib/ownerFormStyles";

type Thread = {
  id: number;
  guestName: string;
  subject: string;
  status: string;
  unreadOwner: number;
  lastMessagePreview: string | null;
  escalated: boolean;
  bookingId: number | null;
  propertyId: number | null;
  propertyName: string | null;
  lastMessageAt: string;
};

type Message = {
  id: number;
  senderRole: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
};

type Inbox = {
  threads: Thread[];
  stats: { total: number; unread: number; escalated: number };
  quickReplies: Array<{ key: string }>;
};

type ThreadDetail = {
  thread: Thread & { internalNotes: string | null };
  messages: Message[];
  quickReplies: Array<{ key: string }>;
};

export default function OwnerMessages() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [detail, setDetail] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [draft, setDraft] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const loadInbox = useCallback(() => {
    setLoading(true);
    const q = unreadOnly ? "?unreadOnly=true" : "";
    apiFetch<Inbox>(`/owner/messages/inbox${q}`)
      .then(setInbox)
      .catch(() => setInbox(null))
      .finally(() => setLoading(false));
  }, [unreadOnly]);

  useEffect(() => { loadInbox(); }, [loadInbox]);

  const openThread = async (id: number) => {
    setSelectedId(id);
    const data = await apiFetch<ThreadDetail>(`/owner/messages/threads/${id}`);
    setDetail(data);
    setInternalNote(data.thread.internalNotes ?? "");
    loadInbox();
  };

  const sendMessage = async (text?: string) => {
    if (!selectedId) return;
    const body = (text ?? draft).trim();
    if (!body) return;
    setSaving(true);
    try {
      await apiFetch(`/owner/messages/threads/${selectedId}/messages`, {
        method: "POST",
        body: JSON.stringify({ body }),
      });
      setDraft("");
      await openThread(selectedId);
    } finally {
      setSaving(false);
    }
  };

  const saveInternalNote = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      await apiFetch(`/owner/messages/threads/${selectedId}`, {
        method: "PATCH",
        body: JSON.stringify({ internalNotes: internalNote }),
      });
      await openThread(selectedId);
    } finally {
      setSaving(false);
    }
  };

  const escalate = async () => {
    if (!selectedId || !confirm(t("owner_msg_escalate_confirm"))) return;
    await apiFetch(`/owner/messages/threads/${selectedId}`, {
      method: "PATCH",
      body: JSON.stringify({ escalate: true }),
    });
    await openThread(selectedId);
    loadInbox();
  };

  const s = inbox?.stats;

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_messages_title")}
        subtitle={t("owner_mod_messages_desc")}
        actions={
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: "#F5EDE4" }}>
            <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
            {t("owner_msg_unread_only")}
          </label>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {s && (
          <div className="grid grid-cols-3 gap-3">
            <AdminKpiCard label={t("owner_msg_total")} value={s.total} icon={<MessageSquare className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_msg_unread")} value={s.unread} icon={<MessageSquare className="w-4 h-4" />} status={s.unread > 0 ? "warning" : "good"} />
            <AdminKpiCard label={t("owner_msg_escalated")} value={s.escalated} icon={<Flag className="w-4 h-4" />} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 min-h-[480px]">
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            {loading ? (
              <p className="p-4 text-sm opacity-60">{t("admin_loading")}</p>
            ) : (inbox?.threads.length ?? 0) === 0 ? (
              <p className="p-4 text-sm opacity-60">{t("owner_msg_none")}</p>
            ) : (
              <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
                {inbox!.threads.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => openThread(th.id)}
                    className="w-full text-start px-4 py-3 hover:bg-black/5 transition-colors"
                    style={{ background: selectedId === th.id ? "rgba(201,119,78,0.08)" : undefined }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-sm truncate">{th.guestName}</p>
                      {th.unreadOwner > 0 && (
                        <span className="text-xs font-bold px-1.5 py-0.5 rounded-full shrink-0" style={{ background: "#C9774E", color: "#1A140F" }}>
                          {th.unreadOwner}
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-70 truncate mt-0.5">{th.subject}</p>
                    {th.lastMessagePreview && <p className="text-xs opacity-50 truncate mt-1">{th.lastMessagePreview}</p>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl flex flex-col" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            {!detail ? (
              <p className="p-8 text-sm opacity-60 text-center m-auto">{t("owner_msg_select")}</p>
            ) : (
              <>
                <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                  <div>
                    <p className="font-semibold text-sm">{detail.thread.guestName}</p>
                    <p className="text-xs opacity-60">{detail.thread.subject}</p>
                    {detail.thread.propertyName && <p className="text-xs opacity-50">{detail.thread.propertyName}</p>}
                  </div>
                  <div className="flex gap-2">
                    {detail.thread.bookingId && (
                      <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => navigate(`/owner/bookings/${detail.thread.bookingId}`)}>
                        {t("owner_view_booking")}<ChevronRight className="w-3 h-3 ms-1" />
                      </Button>
                    )}
                    {!detail.thread.escalated && (
                      <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={escalate}>
                        <Flag className="w-3 h-3 me-1" />{t("owner_msg_escalate")}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[360px]">
                  {detail.messages.filter((m) => !m.isInternal).map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.senderRole === "owner" ? "ms-auto" : ""}`}
                      style={{
                        background: m.senderRole === "owner" ? "rgba(201,119,78,0.15)" : "rgba(var(--ink-rgb),0.06)",
                        color: "var(--ink)",
                      }}
                    >
                      <p className="text-xs font-bold opacity-60 mb-1">
                        {m.senderRole === "owner" ? t("owner_msg_you") : detail.thread.guestName}
                      </p>
                      {m.body}
                    </div>
                  ))}
                </div>

                {(detail.quickReplies?.length ?? 0) > 0 && (
                  <div className="px-4 py-2 flex flex-wrap gap-2 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
                    {detail.quickReplies.map((qr) => (
                      <button
                        key={qr.key}
                        type="button"
                        onClick={() => sendMessage(t(qr.key as Parameters<typeof tr>[0]))}
                        className="text-xs px-2.5 py-1 rounded-lg font-semibold"
                        style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}
                      >
                        {t(qr.key as Parameters<typeof tr>[0])}
                      </button>
                    ))}
                  </div>
                )}

                <div className="p-4 border-t space-y-3" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                  <div className="flex gap-2">
                    <input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={t("owner_msg_reply_ph")}
                      className={`${ownerFieldClass} flex-1`}
                      onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                    />
                    <Button size="sm" className="rounded-xl" disabled={saving || !draft.trim()} onClick={() => sendMessage()}>
                      <Send className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div>
                    <p className="text-xs font-bold opacity-60 mb-1 flex items-center gap-1"><StickyNote className="w-3 h-3" />{t("owner_msg_internal_notes")}</p>
                    <textarea
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      rows={2}
                      className={ownerFieldTextareaClass}
                      placeholder={t("owner_msg_internal_ph")}
                    />
                    <Button size="sm" variant="outline" className="rounded-xl mt-2 text-xs" disabled={saving} onClick={saveInternalNote}>
                      {t("owner_msg_save_notes")}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </OwnerLayout>
  );
}
