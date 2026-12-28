"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ActionStatus } from "@/components/ui/bits";
import { ConfirmButton } from "@/components/ui/confirm";
import { api, useAction } from "@/lib/client/api";

export function WorksheetActions({
  id,
  questions,
  marks,
  editing,
}: {
  id: string;
  questions: number;
  marks: string;
  editing: boolean;
}) {
  const router = useRouter();
  const { run, ...status } = useAction();
  return (
    <>
      <ActionStatus {...status} />
      <ConfirmButton
        label="Delete draft"
        className="btn quiet"
        title="Delete this draft?"
        confirmLabel="Delete draft"
        disabled={status.busy}
        onConfirm={() =>
          run(async () => {
            await api("DELETE", `/api/worksheets/${id}`);
            router.push("/revision");
          })
        }
      >
        <p>This cannot be undone.</p>
      </ConfirmButton>
      {editing ? (
        <Link className="btn" href={`/revision/${id}`}>
          Preview
        </Link>
      ) : (
        <ConfirmButton
          label="Review and approve"
          className="btn primary"
          title="Approve this worksheet?"
          confirmLabel="Approve worksheet"
          disabled={status.busy}
          onConfirm={() =>
            run(() => api("POST", `/api/worksheets/${id}/approve`).then(() => "Approved"))
          }
        >
          <p>
            {questions} {questions === 1 ? "question" : "questions"}, {marks} marks. Read the
            questions and the answer sheet first. After approval you can print it, and a change
            makes a new revision.
          </p>
        </ConfirmButton>
      )}
    </>
  );
}
