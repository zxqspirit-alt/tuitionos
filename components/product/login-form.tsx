"use client";
import { type FormEvent, useState } from "react";

export function LoginForm({
  demo,
}: {
  demo: { email: string; label: string; password: string }[];
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    if (response?.ok) {
      window.location.assign("/today");
      return;
    }
    setBusy(false);
    setError(
      !response
        ? "Could not reach TuitionOS. Check that it is running."
        : response.status === 429
          ? "Too many attempts. Wait a minute, then try again."
          : response.status === 403
            ? "Open TuitionOS at the address set in APP_URL, then sign in."
            : "That email and password do not match.",
    );
  }

  return (
    <>
      <form className="stack" method="post" onSubmit={signIn}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}
        <button className="btn primary wide" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
      {demo.length > 0 && (
        <section className="stack tight">
          <h2>Demo logins</h2>
          <p className="small muted">All data is fictional. Pick one to fill the form.</p>
          <div>
            {demo.map((d) => (
              <button
                type="button"
                className="candidate"
                key={d.email}
                onClick={() => {
                  setEmail(d.email);
                  setPassword(d.password);
                }}
              >
                {d.label}
                <span className="hint">{d.email}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
