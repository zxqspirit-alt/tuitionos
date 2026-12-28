import type { Metadata } from "next";
import Link from "next/link";
import { StateTag } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { can } from "@/lib/auth/permissions";
import { formatMarks } from "@/lib/domain/marks";
import { formatDate, longDay } from "@/lib/i18n/format";
import { firstValues, type SearchParams } from "@/lib/server-page";
import { getToday } from "@/lib/services/today";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("bank.read");
  const { denied } = await firstValues(searchParams);
  const { tasks, upcoming, documents } = await getToday(ctx);
  const canCreate = can(ctx.role, "tests.write");
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>{longDay()}</h1>
          <p>
            {tasks.length === 0
              ? "Nothing is waiting for you."
              : tasks.length === 1
                ? "One thing is waiting."
                : `${tasks.length} things are waiting.`}
          </p>
        </div>
      </div>
      {denied && (
        <div className="notice" role="alert">
          Your role does not include that page. Ask the owner if you need it.
        </div>
      )}
      {tasks.length > 0 && (
        <section aria-label="Waiting for you">
          {tasks.map((task) => (
            <div className="margin-row" key={task.href + task.label}>
              <span className={`figure ${task.urgent ? "urgent" : ""}`}>{task.count}</span>
              <div>
                <h3>{task.label}</h3>
                <div className="muted">{task.text}</div>
              </div>
              <Link className="btn" href={task.href}>
                {task.action}
              </Link>
            </div>
          ))}
        </section>
      )}
      <div className="columns">
        <section className="stack tight">
          <h2>Upcoming tests</h2>
          {upcoming.length === 0 ? (
            <div className="empty">
              <p>No tests from today onwards.</p>
              {canCreate && (
                <Link className="btn" href="/tests/new">
                  Create a test from a template
                </Link>
              )}
            </div>
          ) : (
            <div>
              {upcoming.map((test) => (
                <div className="margin-row" key={test.id}>
                  <span className="date">{formatDate(test.testDate).replace(/ \d{4}$/, "")}</span>
                  <div>
                    <Link
                      className="strong"
                      href={
                        test.state === "draft" && canCreate
                          ? `/tests/${test.id}/editor`
                          : `/tests/${test.id}/preview`
                      }
                    >
                      {test.title}
                    </Link>
                    <div className="muted">
                      {test.batch}, {formatMarks(test.totalMarks)} marks
                    </div>
                  </div>
                  <StateTag state={test.state} />
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="stack tight">
          <h2>Recent documents</h2>
          {documents.length === 0 ? (
            <div className="empty">
              <p>Approved papers and worksheets will appear here.</p>
            </div>
          ) : (
            <div>
              {documents.map((d) => (
                <div className="row" key={d.href + d.revision}>
                  <Link className="strong" href={d.href}>
                    {d.title}
                  </Link>
                  <div className="muted">
                    {d.kind}, revision {d.revision}, approved {formatDate(d.at!)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
