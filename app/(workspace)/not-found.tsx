import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>We could not find that</h1>
      <p>It may have been deleted, or your login may not have access to it.</p>
      <div>
        <Link className="btn" href="/today">
          Go to Today
        </Link>
      </div>
    </main>
  );
}
