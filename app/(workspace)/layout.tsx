import type { ReactNode } from "react";
import { Nav } from "@/components/product/nav";
import { pageViewer } from "@/lib/auth/context";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { ctx, userName, orgName } = await pageViewer("bank.read");
  return (
    <>
      <Nav role={ctx.role} userName={userName} orgName={orgName} />
      <div id="main" tabIndex={-1}>
        {children}
      </div>
    </>
  );
}
