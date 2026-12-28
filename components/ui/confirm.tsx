"use client";
import { type ReactNode, useId, useRef, useState } from "react";

/** A button that explains what will happen before it does something that cannot be undone. */
export function ConfirmButton({
  label,
  title,
  children,
  confirmLabel,
  onConfirm,
  reasonLabel,
  className = "btn",
  disabled,
}: {
  label: string;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  onConfirm: (reason: string) => unknown;
  /** When set, a reason must be typed first. */
  reasonLabel?: string;
  className?: string;
  disabled?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const id = useId();
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        onClick={() => dialog.current?.showModal()}
      >
        {label}
      </button>
      <dialog ref={dialog} aria-labelledby={`${id}-title`}>
        <form
          method="dialog"
          className="stack"
          onSubmit={() => {
            onConfirm(reason);
            setReason("");
          }}
        >
          <h2 id={`${id}-title`}>{title}</h2>
          {children}
          {reasonLabel && (
            <div className="field">
              <label htmlFor={`${id}-reason`}>{reasonLabel}</label>
              <input
                id={`${id}-reason`}
                required
                maxLength={300}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}
          <div className="actions">
            <button className="btn primary">{confirmLabel}</button>
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
