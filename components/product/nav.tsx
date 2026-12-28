"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { can, type Role } from "@/lib/auth/permissions";
import { t } from "@/lib/i18n/en";

const LINKS = [
  { href: "/today", label: t.nav.today, permission: "bank.read" },
  { href: "/bank", label: t.nav.bank, permission: "bank.read" },
  { href: "/tests", label: t.nav.tests, permission: "tests.read" },
  { href: "/results", label: t.nav.results, permission: "results.use" },
  { href: "/revision", label: t.nav.revision, permission: "revision.use" },
  { href: "/settings", label: t.nav.settings, permission: "org.manage" },
] as const;

export function Nav({
  role,
  userName,
  orgName,
}: {
  role: Role;
  userName: string;
  orgName: string;
}) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  // The menu closes by itself after moving to another page.
  const open = openOn === path;
  async function signOut() {
    await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    window.location.assign("/login");
  }
  return (
    <header className={`top ${open ? "open" : ""}`}>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Link href="/today" className="brand">
        TuitionOS
      </Link>
      <button
        type="button"
        className="btn quiet menu-button"
        aria-expanded={open}
        onClick={() => setOpenOn(open ? null : path)}
      >
        {t.nav.menu}
      </button>
      <nav aria-label="Main">
        {LINKS.filter((l) => can(role, l.permission)).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={path.startsWith(l.href) ? "page" : undefined}
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="who">
        <span className="small muted">
          {userName}, {orgName}
        </span>
        <button type="button" className="btn quiet" onClick={signOut}>
          {t.nav.signOut}
        </button>
        {can(role, "tests.write") && (
          <Link href="/tests/new" className="btn primary">
            {t.nav.createTest}
          </Link>
        )}
      </div>
    </header>
  );
}
