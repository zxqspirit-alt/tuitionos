import Link from "next/link";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n/en";

export function StateTag({ state }: { state: keyof typeof t.state }) {
  const tone = { draft: "", archived: "", review: "amber", approved: "blue", verified: "blue" }[
    state
  ];
  return <span className={`tag ${tone}`}>{t.state[state]}</span>;
}

/** Connects a label, hint and error message to the single control inside it. */
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {error && (
        <span className="error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}
/** Accessibility attributes for the control inside a Field. */
export const describe = (id: string, error?: string, hint?: boolean) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby":
    [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined,
});

export function Pager({
  page,
  pages,
  query = {},
}: {
  page: number;
  pages: number;
  query?: Record<string, string>;
}) {
  if (pages <= 1) return null;
  const href = (n: number) => `?${new URLSearchParams({ ...query, page: String(n) })}`;
  return (
    <nav className="pager" aria-label="Pages">
      <span className="muted">
        Page {page} of {pages}
      </span>
      <span className="actions">
        {page > 1 && (
          <Link className="btn" href={href(page - 1)}>
            Previous page
          </Link>
        )}
        {page < pages && (
          <Link className="btn" href={href(page + 1)}>
            Next page
          </Link>
        )}
      </span>
    </nav>
  );
}

export function ActionStatus({
  error,
  done,
  busy,
}: {
  error: string;
  done: string;
  busy: boolean;
}) {
  return (
    <>
      <span className="status" role="status">
        {busy ? "Working..." : done}
      </span>
      {error && (
        <div className="notice" role="alert" style={{ flexBasis: "100%" }}>
          {error}
        </div>
      )}
    </>
  );
}
