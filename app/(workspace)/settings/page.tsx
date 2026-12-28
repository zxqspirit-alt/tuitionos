import type { Metadata } from "next";
import Link from "next/link";
import {
  BatchesPanel,
  DataPanel,
  InstitutePanel,
  SubjectsPanel,
  TeamPanel,
} from "@/components/product/settings-panels";
import { Pager } from "@/components/ui/bits";
import { pageViewer } from "@/lib/auth/context";
import { t } from "@/lib/i18n/en";
import { formatTime } from "@/lib/i18n/format";
import { firstValues, type SearchParams } from "@/lib/server-page";
import { countExpired, getSettings, listActivity } from "@/lib/services/settings";
import { listQuery } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Settings" };

const TABS = {
  institute: "Institute",
  subjects: "Subjects and topics",
  batches: "Batches and codes",
  team: "Team",
  data: "Data and privacy",
  activity: "Activity",
};
type Tab = keyof typeof TABS;

export default async function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const { ctx } = await pageViewer("org.manage");
  const values = await firstValues(searchParams);
  const tab: Tab = values.tab && values.tab in TABS ? (values.tab as Tab) : "institute";
  const settings = await getSettings(ctx);
  const activity =
    tab === "activity" ? await listActivity(ctx, listQuery.parse(values).page) : null;
  return (
    <main className="page">
      <div className="head">
        <div>
          <h1>Settings</h1>
          <p>Only owners can see this page.</p>
        </div>
      </div>
      <nav className="tabs" aria-label="Settings">
        {Object.entries(TABS).map(([id, label]) => (
          <Link
            key={id}
            href={`/settings?tab=${id}`}
            aria-current={id === tab ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {tab === "institute" && <InstitutePanel org={settings.org} />}
      {tab === "subjects" && <SubjectsPanel {...settings} />}
      {tab === "batches" && <BatchesPanel {...settings} />}
      {tab === "team" && <TeamPanel members={settings.members} />}
      {tab === "data" && (
        <DataPanel days={settings.org.retentionDays} expired={await countExpired(ctx)} />
      )}
      {activity && (
        <>
          <div className="scroll" tabIndex={0} role="region" aria-label="Activity log">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>What</th>
                </tr>
              </thead>
              <tbody>
                {activity.items.map((a) => (
                  <tr key={a.id}>
                    <td className="nowrap">{formatTime(a.at)}</td>
                    <td>{a.actor}</td>
                    <td>
                      {t.audit[a.action] ?? a.action}
                      {a.detail.reason && <div className="muted">Reason: {a.detail.reason}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={activity.page} pages={activity.pages} query={{ tab }} />
        </>
      )}
    </main>
  );
}
