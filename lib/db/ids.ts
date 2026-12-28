import { createHash, randomUUID } from "node:crypto";

let source: () => string = randomUUID;
export const newId = () => source();

/** Seed data uses repeatable ids so that a reset gives the same links every time. */
export async function withRepeatableIds<T>(label: string, run: () => Promise<T>): Promise<T> {
  let n = 0;
  source = () => {
    const h = createHash("sha256").update(`${label}:${n++}`).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
  };
  try {
    return await run();
  } finally {
    source = randomUUID;
  }
}
