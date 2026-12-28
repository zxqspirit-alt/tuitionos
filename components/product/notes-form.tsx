"use client";
import { useState } from "react";
import { ActionStatus } from "@/components/ui/bits";
import { api, useAction } from "@/lib/client/api";

export function NotesForm({
  testId,
  revisionId,
  lock,
  notes,
}: {
  testId: string;
  revisionId: string;
  lock: number;
  notes: string;
}) {
  const { run, ...status } = useAction();
  const [text, setText] = useState(notes);
  return (
    <form
      className="stack tight"
      style={{ maxWidth: 720 }}
      onSubmit={(e) => {
        e.preventDefault();
        run(() =>
          api("PUT", `/api/tests/${testId}/results`, {
            revisionId,
            lock,
            notes: text,
            entries: [],
          }).then(() => "Notes saved"),
        );
      }}
    >
      <div className="field">
        <label htmlFor="notes">Teacher notes for this test</label>
        <textarea
          id="notes"
          rows={3}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-describedby="notes-hint"
        />
        <span className="hint" id="notes-hint">
          Write about topics and teaching. Do not write names or personal details.
        </span>
      </div>
      <div className="actions">
        <button className="btn" disabled={status.busy || text === notes}>
          Save notes
        </button>
        <ActionStatus {...status} />
      </div>
    </form>
  );
}
