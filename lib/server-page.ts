import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AppError } from "./http/errors";

/** Loads page data. A record that is missing or outside the viewer's scope shows the 404 page. */
export async function load<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }
}

export function pageId(value: string): string {
  if (!z.uuid().safeParse(value).success) notFound();
  return value;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export async function firstValues(params: SearchParams): Promise<Record<string, string>> {
  return Object.fromEntries(
    Object.entries(await params).flatMap(([k, v]) => {
      const value = Array.isArray(v) ? v[0] : v;
      return value === undefined ? [] : [[k, value]];
    }),
  );
}
