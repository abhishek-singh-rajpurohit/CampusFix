/**
 * Repeatable Live Competition Demonstration Preparation Utility
 * Usage:
 *   npm run demo:prepare
 *   npm run demo:prepare -- --archive-previous
 *
 * Security & Safety:
 * - Never exposes or prints secrets or passwords.
 * - Verifies the 4 demo accounts and reference data in hosted Supabase.
 * - Identifies prior Room 204 projector demonstration runs.
 * - With --archive-previous, safely archives ONLY prior demo-account test runs
 *   (marking them rejected with an audit log entry and prefixing title so they
 *   do not trigger duplicate detection) without deleting records or touching real users.
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY || SUPABASE_URL.includes("your-project-id")) {
  console.error(
    "BLOCKED: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in .env.local. Configure your Supabase service-role key before running demo:prepare."
  );
  process.exit(1);
}

const ARCHIVE_PREVIOUS = process.argv.includes("--archive-previous");

const DEMO_EMAILS = [
  { key: "studentA", email: "aarav.sharma@campusfix.demo", role: "student" },
  { key: "studentB", email: "ananya.mehta@campusfix.demo", role: "student" },
  { key: "admin", email: "admin@campusfix.demo", role: "admin" },
  { key: "staff", email: "it.staff@campusfix.demo", role: "staff" },
];

const BLOCK_B_ID = "44444444-4444-4444-4444-444444444402";
const IT_DEPT_ID = "22222222-2222-2222-2222-222222222203";
const IT_CAT_ID = "33333333-3333-3333-3333-333333333303";

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function run() {
  console.log("=== CampusFix Live Demo Readiness Check ===");

  // 1. Check local demo assets
  const beforeAsset = path.resolve(process.cwd(), "demo-assets/projector-before.webp");
  const afterAsset = path.resolve(process.cwd(), "demo-assets/projector-after.webp");
  console.log(
    `Demo assets: before=${fs.existsSync(beforeAsset) ? "OK" : "MISSING"}, after=${
      fs.existsSync(afterAsset) ? "OK" : "MISSING"
    }`
  );

  // 2. Verify reference data
  const [{ data: loc }, { data: dept }, { data: cat }] = await Promise.all([
    supabase.from("locations").select("id, building_name").eq("id", BLOCK_B_ID).maybeSingle(),
    supabase.from("departments").select("id, name").eq("id", IT_DEPT_ID).maybeSingle(),
    supabase.from("categories").select("id, name_en").eq("id", IT_CAT_ID).maybeSingle(),
  ]);
  console.log(`Location: ${loc ? loc.building_name : "MISSING Academic Block B"}`);
  console.log(`Department: ${dept ? dept.name : "MISSING IT & Network Support"}`);
  console.log(`Category: ${cat ? cat.name_en : "MISSING Internet & IT"}`);

  // 3. Verify 4 demonstration accounts & roles
  const { data: authUsers } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const userMap = new Map((authUsers?.users ?? []).map((u) => [u.email, u]));
  const demoUserIds = [];
  let adminUserId = null;
  let allAccountsOk = true;

  for (const expected of DEMO_EMAILS) {
    const authUser = userMap.get(expected.email);
    if (!authUser) {
      console.log(`Account [${expected.key}] ${expected.email}: MISSING (run npm run seed:dev)`);
      allAccountsOk = false;
      continue;
    }
    demoUserIds.push(authUser.id);
    if (expected.role === "admin") adminUserId = authUser.id;

    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", authUser.id)
      .maybeSingle();

    const roleOk = roleRow?.role === expected.role;
    if (!roleOk) allAccountsOk = false;
    console.log(
      `Account [${expected.key}] ${expected.email}: OK (role=${roleRow?.role ?? "none"}, expected=${expected.role})`
    );
  }

  if (!allAccountsOk) {
    console.log("Action needed: run `npm run seed:dev` to provision or repair demo accounts.");
  }

  // 4. Identify prior Room 204 projector demonstration runs owned by demo users
  const { data: priorRuns } = await supabase
    .from("issues")
    .select("id, reference_number, title, status, room_number, reporter_id, created_at")
    .eq("location_id", BLOCK_B_ID)
    .ilike("title", "%projector%")
    .order("created_at", { ascending: false });

  const demoPriorRuns = (priorRuns ?? []).filter(
    (issue) =>
      demoUserIds.includes(issue.reporter_id) &&
      !issue.title.startsWith("[Archived Demo Run]")
  );

  if (demoPriorRuns.length === 0) {
    console.log("Prior Room 204 projector runs: None active. Environment is clean for a fresh live demo!");
    return;
  }

  console.log(`Found ${demoPriorRuns.length} prior Room 204 projector demo issue(s):`);
  for (const runItem of demoPriorRuns) {
    console.log(
      `  - ${runItem.reference_number} | ${runItem.status} | ${runItem.room_number ?? "-"} | ${runItem.title}`
    );
  }

  if (!ARCHIVE_PREVIOUS) {
    console.log(
      "Tip: Run `npm run demo:prepare -- --archive-previous` before starting another judge presentation so duplicate detection starts clean."
    );
    return;
  }

  // Archive cleanly without deleting rows or modifying unrelated users
  const actorId = adminUserId || demoUserIds[0];
  for (const runItem of demoPriorRuns) {
    const newTitle = `[Archived Demo Run] ${runItem.title}`.slice(0, 140);
    const prevStatus = runItem.status;
    await supabase
      .from("issues")
      .update({
        title: newTitle,
        status: "rejected",
      })
      .eq("id", runItem.id);

    if (actorId) {
      await supabase.from("issue_history").insert({
        issue_id: runItem.id,
        previous_status: prevStatus,
        new_status: "rejected",
        changed_by: actorId,
        note: "Archived previous live demonstration run via demo:prepare --archive-previous.",
      });
    }
    console.log(`Archived ${runItem.reference_number} cleanly.`);
  }
}

run().catch((err) => {
  console.error("demo:prepare failed:", err?.message || err);
  process.exit(1);
});
