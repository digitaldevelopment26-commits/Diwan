/** Theme-aware form controls for the owner portal (readable in light & dark mode). */

export const ownerSelectClass =
  "owner-select text-xs font-bold px-3 py-2 rounded-xl border outline-none";

/** For filters sitting on the dark page header gradient */
export const ownerHeaderSelectClass =
  "owner-select owner-select--header text-xs font-bold px-3 py-2 rounded-xl border outline-none";

export const ownerFieldClass =
  "owner-field w-full text-sm px-3 py-2 rounded-xl border outline-none";

export const ownerFieldTextareaClass =
  "owner-field w-full text-sm px-3 py-2 rounded-xl border outline-none resize-y";

/** @deprecated Use ownerFieldClass — kept for gradual migration */
export const ownerFieldStyle = {
  borderColor: "rgba(var(--ink-rgb),0.16)",
  background: "rgba(var(--ink-rgb),0.04)",
  color: "var(--ink)",
} as const;
