import type { APIRequestContext } from "@playwright/test";
import { DEMO_LOGINS, OTHER_LOGIN } from "../../lib/demo/logins";

export const LOGINS = {
  owner: DEMO_LOGINS[0].email,
  teacher: DEMO_LOGINS[1].email,
  reviewer: DEMO_LOGINS[2].email,
  second: DEMO_LOGINS[3].email,
  other: OTHER_LOGIN.email,
};
export type Who = keyof typeof LOGINS;
export const sessionFile = (who: Who) => `test-results/sessions/${who}.json`;
export const ORIGIN = "http://localhost:3100";

export async function data<T>(request: APIRequestContext, url: string): Promise<T> {
  const response = await request.get(url);
  if (!response.ok()) throw new Error(`${url}: ${response.status()} ${await response.text()}`);
  return (await response.json()).data as T;
}
