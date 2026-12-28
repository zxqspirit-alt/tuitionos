import type { Metadata } from "next";
import { WorksheetBuilder } from "@/components/product/worksheet-builder";
import { pageViewer } from "@/lib/auth/context";
import { firstValues, type SearchParams } from "@/lib/server-page";
import { catalogue } from "@/lib/services/shared";

export const metadata: Metadata = { title: "Create worksheet" };

export default async function NewWorksheetPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("revision.use");
  const { batchId, topicIds } = await firstValues(searchParams);
  const { batches, topics } = await catalogue(ctx);
  const batch = batches.find((b) => b.id === batchId) ?? batches[0];
  const wanted = topicIds?.split(",") ?? [];
  const chosen = topics.filter((x) => x.subjectId === batch?.subjectId && wanted.includes(x.id));
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Create worksheet</h1>
          <p>Pick approved questions. The answer sheet prints separately.</p>
        </div>
      </div>
      {batch ? (
        <WorksheetBuilder
          batches={batches}
          topics={topics}
          initial={{
            batchId: batch.id,
            title:
              chosen.length > 0
                ? `${chosen.map((x) => x.name).join(" and ")}: Practice`.slice(0, 120)
                : "",
            instructions: "Show your working.",
            topicIds: chosen.map((x) => x.id),
            versionIds: [],
          }}
        />
      ) : (
        <div className="empty">
          <h2>You have no class batch</h2>
          <p>Ask the owner to add one or assign one to you in Settings.</p>
        </div>
      )}
    </main>
  );
}
