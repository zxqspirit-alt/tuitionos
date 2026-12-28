"use client";
import { useRouter } from "next/navigation";
import { ActionStatus } from "@/components/ui/bits";
import { api, useAction } from "@/lib/client/api";

/** Copies an approved document into a new draft. `goTo` may contain {id} for the new record. */
export function ReviseButton({ url, goTo }: { url: string; goTo: string }) {
  const router = useRouter();
  const { run, ...status } = useAction();
  return (
    <>
      <ActionStatus {...status} />
      <button
        className="btn"
        disabled={status.busy}
        onClick={() =>
          run(async () => {
            const { id } = await api<{ id: string }>("POST", url);
            router.push(goTo.replace("{id}", id));
          })
        }
      >
        Make a new revision
      </button>
    </>
  );
}
