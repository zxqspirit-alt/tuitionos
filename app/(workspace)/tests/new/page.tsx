import type { Metadata } from "next";
import { TestBuilder } from "@/components/product/test-builder";
import { pageViewer } from "@/lib/auth/context";
import { firstValues, load, pageId, type SearchParams } from "@/lib/server-page";
import { catalogue } from "@/lib/services/shared";
import { getTest, listTemplates } from "@/lib/services/tests";

export const metadata: Metadata = { title: "Create test" };

export default async function NewTestPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("tests.write");
  const { from } = await firstValues(searchParams);
  const [{ topics, batches }, templates, source] = await Promise.all([
    catalogue(ctx),
    listTemplates(ctx),
    from ? load(() => getTest(ctx, pageId(from))) : null,
  ]);
  const copied = source?.revisions[0];
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Create test</h1>
          <p>
            Set the pattern first. TuitionOS then fills it with approved questions from your bank.
          </p>
        </div>
      </div>
      {batches.length === 0 ? (
        <div className="empty">
          <h2>You have no class batch</h2>
          <p>Ask the owner to add one or assign one to you in Settings.</p>
        </div>
      ) : (
        <TestBuilder
          topics={topics}
          batches={batches}
          templates={templates}
          initial={
            source && copied
              ? {
                  batchId: source.batch.id,
                  title: `${copied.title} (copy)`.slice(0, 120),
                  durationMinutes: copied.durationMinutes,
                  instructions: copied.instructions,
                  blueprint: copied.blueprint,
                }
              : null
          }
        />
      )}
    </main>
  );
}
