import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "../db/client";
import * as schema from "../db/schema";
import { env } from "../env";

async function create() {
  const { user, session, account, verification } = schema;
  return betterAuth({
    appName: "TuitionOS",
    baseURL: env.appUrl,
    secret: env.authSecret,
    database: drizzleAdapter(await getDb(), {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    // Accounts come from the seed only. There is no public registration.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10 },
    session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 60 },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 200,
      customRules: { "/sign-in/email": { window: 60, max: 10 } },
    },
    advanced: {
      database: { generateId: () => randomUUID() },
      useSecureCookies: env.appUrl.startsWith("https://"),
    },
    telemetry: { enabled: false },
  });
}

const store = globalThis as unknown as { tuitionosAuth?: ReturnType<typeof create> };

export function getAuth() {
  store.tuitionosAuth ??= create().catch((error) => {
    store.tuitionosAuth = undefined;
    throw error;
  });
  return store.tuitionosAuth;
}
