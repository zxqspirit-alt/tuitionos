"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionStatus } from "@/components/ui/bits";
import { ConfirmButton } from "@/components/ui/confirm";
import { api, useAction } from "@/lib/client/api";

export function QuestionActions(props: {
  questionId: string;
  versionId: string;
  state: "draft" | "review" | "approved";
  archived: boolean;
  canRevise: boolean;
  canDelete: boolean;
  canArchive: boolean;
}) {
  const router = useRouter();
  const { run, ...status } = useAction();
  const { questionId, versionId } = props;
  return (
    <div className="actions">
      <ActionStatus {...status} />
      {props.state === "draft" && props.canDelete && (
        <ConfirmButton
          label="Delete draft"
          title="Delete this draft?"
          confirmLabel="Delete draft"
          onConfirm={() =>
            run(async () => {
              const { questionRemains } = await api<{ questionRemains: boolean }>(
                "DELETE",
                `/api/question-versions/${versionId}`,
              );
              if (!questionRemains) router.push("/bank");
            })
          }
        >
          <p>This cannot be undone. Approved versions are not affected.</p>
        </ConfirmButton>
      )}
      {props.canArchive && !props.archived && (
        <ConfirmButton
          label="Archive"
          title="Archive this question?"
          confirmLabel="Archive"
          onConfirm={() =>
            run(() => api("POST", `/api/questions/${questionId}/archive`).then(() => "Archived"))
          }
        >
          <p>It will not be offered for new papers. Papers that already use it stay the same.</p>
        </ConfirmButton>
      )}
      {props.canArchive && props.archived && (
        <button
          className="btn"
          disabled={status.busy}
          onClick={() =>
            run(() => api("DELETE", `/api/questions/${questionId}/archive`).then(() => "Restored"))
          }
        >
          Restore
        </button>
      )}
      {props.state === "approved" && props.canRevise && !props.archived && (
        <button
          className="btn primary"
          disabled={status.busy}
          onClick={() =>
            run(() => api("POST", `/api/questions/${questionId}/revisions`).then(() => ""))
          }
        >
          Edit as new version
        </button>
      )}
    </div>
  );
}

export function ReviewPanel({ versionId }: { versionId: string }) {
  const { run, ...status } = useAction();
  const [note, setNote] = useState("");
  const decide = (decision: "approve" | "return") =>
    run(() =>
      api("POST", `/api/question-versions/${versionId}/review`, { decision, note }).then(() =>
        decision === "approve" ? "Approved" : "Returned",
      ),
    );
  return (
    <section className="panel stack">
      <h2>Your review</h2>
      <p>Check the maths, the wording, the marks and that you may use the source.</p>
      <div className="field">
        <label htmlFor="note">Note (needed to return)</label>
        <textarea
          id="note"
          rows={3}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-invalid={status.fields.note ? true : undefined}
          aria-describedby={status.fields.note ? "note-error" : undefined}
        />
        {status.fields.note && (
          <span className="error" id="note-error">
            {status.fields.note}
          </span>
        )}
      </div>
      <div className="actions">
        <button className="btn" disabled={status.busy} onClick={() => decide("return")}>
          Return to writer
        </button>
        <button className="btn primary" disabled={status.busy} onClick={() => decide("approve")}>
          Approve
        </button>
        <ActionStatus {...status} />
      </div>
    </section>
  );
}
