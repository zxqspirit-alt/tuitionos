import type { Metadata } from "next";
import Link from "next/link";
import { Rich } from "@/components/product/rich";
import { Pager, StateTag } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { can } from "@/lib/auth/permissions";
import { formatMarks } from "@/lib/domain/marks";
import { t } from "@/lib/i18n/en";
import { firstValues, type SearchParams } from "@/lib/server-page";
import { listQuestions } from "@/lib/services/questions";
import { catalogue } from "@/lib/services/shared";
import { bankQuery } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Question Bank" };

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));

export default async function BankPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("bank.read");
  const values = await firstValues(searchParams);
  const filter = bankQuery.parse(values);
  const [{ items, page, pages, total }, { subjects, topics }] = await Promise.all([
    listQuestions(ctx, filter),
    catalogue(ctx),
  ]);
  const { page: _page, ...query } = values;
  const filtered = Object.values(query).some(Boolean);
  const { verified: _verified, ...states } = t.state;
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Question bank</h1>
          <p>
            {total} {total === 1 ? "question" : "questions"}
            {filtered ? " found" : ""}. Only approved ones can go into a paper.
          </p>
        </div>
        {can(ctx.role, "bank.write") && (
          <Link className="btn" href="/bank/new">
            Add question
          </Link>
        )}
      </div>
      <form className="filters" action="/bank" key={JSON.stringify(query)}>
        <div className="field search">
          <label htmlFor="q">Search question text</label>
          <input id="q" name="q" type="search" defaultValue={filter.q} />
        </div>
        {subjects.length > 1 && (
          <div className="field">
            <label htmlFor="subjectId">Subject</label>
            <select id="subjectId" name="subjectId" defaultValue={filter.subjectId ?? ""}>
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  Class {s.grade} {s.name}, {s.medium}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="field">
          <label htmlFor="topicId">Topic</label>
          <select id="topicId" name="topicId" defaultValue={filter.topicId ?? ""}>
            <option value="">All topics</option>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="difficulty">Difficulty</label>
          <select id="difficulty" name="difficulty" defaultValue={filter.difficulty ?? ""}>
            <option value="">Any</option>
            {options(t.difficulty)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="type">Type</label>
          <select id="type" name="type" defaultValue={filter.type ?? ""}>
            <option value="">Any</option>
            {options(t.type)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="state">Status</label>
          <select id="state" name="state" defaultValue={filter.state ?? ""}>
            <option value="">Any</option>
            {options(states)}
          </select>
        </div>
        <button className="btn">Search</button>
        {filtered && (
          <Link className="btn quiet" href="/bank">
            Clear
          </Link>
        )}
      </form>
      {items.length === 0 ? (
        <div className="empty">
          <h2>{filtered ? "No questions match" : "The bank is empty"}</h2>
          <p className="muted">
            {filtered
              ? "Try fewer filters or different words."
              : "Add your first question to start."}
          </p>
        </div>
      ) : (
        <div className="scroll">
          <table className="cards">
            <thead>
              <tr>
                <th className="margin">Marks</th>
                <th>Question</th>
                <th>Topic</th>
                <th>Difficulty</th>
                <th>Type</th>
                <th>Written by</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((q) => (
                <tr key={q.id}>
                  <td className="margin">{formatMarks(q.marks)}</td>
                  <td>
                    <Link className="question-link" href={`/bank/${q.id}`}>
                      <Rich>{q.prompt}</Rich>
                    </Link>
                  </td>
                  <td className="meta">{q.topic}</td>
                  <td className="meta">{t.difficulty[q.difficulty]}</td>
                  <td className="meta">{t.type[q.type]}</td>
                  <td>
                    {q.author}
                    <div className="small muted">{q.source}</div>
                  </td>
                  <td>
                    <StateTag state={q.archived ? "archived" : q.state} />
                    {q.state !== "approved" && q.inUse && (
                      <div className="small muted">Version {q.inUse} is in use</div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={pages} query={query} />
    </main>
  );
}
