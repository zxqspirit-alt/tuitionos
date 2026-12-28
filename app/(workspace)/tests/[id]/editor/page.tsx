import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TestEditor } from "@/components/product/test-editor";
import { pageViewer } from "@/lib/auth/context";
import { organization } from "@/lib/db/schema";
import { load, pageId } from "@/lib/server-page";
import { catalogue } from "@/lib/services/shared";
import { getRevision, getTest, paperProblems } from "@/lib/services/tests";

export const metadata: Metadata = { title: "Edit test" };

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await pageViewer("tests.write");
  const id = pageId((await params).id);
  const { revisions } = await load(() => getTest(ctx, id));
  // An approved paper has nothing to edit, so its preview is the right place.
  if (revisions[0]!.state === "approved") redirect(`/tests/${id}/preview`);
  const [paper, { topics }, [org]] = await Promise.all([
    getRevision(ctx, revisions[0]!.id),
    catalogue(ctx),
    ctx.db
      .select({ name: organization.name })
      .from(organization)
      .where(eq(organization.id, ctx.orgId)),
  ]);
  return (
    <TestEditor
      orgName={org!.name}
      batch={paper.batch}
      revision={paper.revision}
      slots={paper.slots}
      topics={topics.filter((x) => x.subjectId === paper.batch.subjectId)}
      problems={paperProblems(paper.revision, paper.slots)}
    />
  );
}
