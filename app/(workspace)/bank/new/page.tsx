import type { Metadata } from "next";
import { QuestionForm } from "@/components/product/question-form";
import { pageViewer } from "@/lib/auth/context";
import { catalogue } from "@/lib/services/shared";

export const metadata: Metadata = { title: "Add question" };

export default async function NewQuestionPage() {
  const { ctx } = await pageViewer("bank.write");
  const { subjects, topics } = await catalogue(ctx);
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Add question</h1>
          <p>Save a draft, then send it for review. Only approved questions can go into a paper.</p>
        </div>
      </div>
      <QuestionForm subjects={subjects} topics={topics} />
    </main>
  );
}
