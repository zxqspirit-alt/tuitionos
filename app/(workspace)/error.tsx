"use client";

export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="page">
      <h1>This page could not load</h1>
      <p>Your saved work is safe. Try again, or go back to Today.</p>
      <div className="actions">
        <button className="btn primary" onClick={reset}>
          Try again
        </button>
        <a className="btn" href="/today">
          Go to Today
        </a>
      </div>
    </main>
  );
}
