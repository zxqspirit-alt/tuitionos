import type { Role } from "../auth/permissions";

export type DemoLogin = { email: string; name: string; role: Role; note: string };
export const DEMO_PASSWORD = "demo-only-2026";
export const DEMO_LOGINS: readonly [DemoLogin, DemoLogin, DemoLogin, DemoLogin] = [
  {
    email: "owner@maple.example",
    name: "Demo Owner",
    role: "owner",
    note: "everything, including settings",
  },
  { email: "teacher@maple.example", name: "Demo Teacher", role: "staff", note: "Class 9 A" },
  {
    email: "reviewer@maple.example",
    name: "Demo Reviewer",
    role: "reviewer",
    note: "reviews questions, sees no marks",
  },
  { email: "teacher2@maple.example", name: "Second Teacher", role: "staff", note: "Class 9 B" },
];
/** Belongs to a different institute. Used to check that nothing crosses over. */
export const OTHER_LOGIN: DemoLogin = {
  email: "owner@banyan.example",
  name: "Banyan Owner",
  role: "owner",
  note: "a different institute",
};
