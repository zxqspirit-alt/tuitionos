import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/product/login-form";
import { viewerFrom } from "@/lib/auth/context";
import { DEMO_LOGINS, DEMO_PASSWORD } from "@/lib/demo/logins";
import { env } from "@/lib/env";
import { t } from "@/lib/i18n/en";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await viewerFrom(await headers())) redirect("/today");
  const demo = env.demoMode
    ? DEMO_LOGINS.map((l) => ({
        email: l.email,
        label: `${t.role[l.role]}: ${l.note}`,
        password: DEMO_PASSWORD,
      }))
    : [];
  return (
    <main className="login">
      <div>
        <h1>TuitionOS</h1>
        <p className="muted">Papers, marks and revision work for tuition teachers.</p>
      </div>
      <LoginForm demo={demo} />
    </main>
  );
}
