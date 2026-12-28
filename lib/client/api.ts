"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly fields: Record<string, string> = {},
    readonly status = 0,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  url: string,
  body?: unknown,
  idempotencyKey?: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Could not reach TuitionOS. Check that it is running, then try again.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) window.location.assign("/login");
    throw new ApiError(
      result?.error?.message ?? "Something went wrong. Please try again.",
      result?.error?.fieldErrors ?? {},
      response.status,
    );
  }
  return result.data as T;
}

/** Sent with a create request so that a repeated click cannot make two records. */
export const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

/** Runs one action at a time and keeps its busy, error and success state for the screen. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const run = useCallback(
    async (work: () => Promise<string | void>): Promise<boolean> => {
      setBusy(true);
      setError("");
      setDone("");
      setFields({});
      try {
        setDone((await work()) ?? "");
        router.refresh();
        return true;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
        if (e instanceof ApiError) setFields(e.fields);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [router],
  );
  return { run, busy, error, done, fields };
}
