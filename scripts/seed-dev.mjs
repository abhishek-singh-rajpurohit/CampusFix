/**
 * Development Demo Seed Script for CampusFix
 * Usage: node --env-file=.env.local scripts/seed-dev.mjs
 *
 * Security:
 * - Refuses to run in production unless --force-demo is explicitly passed.
 * - Never embeds passwords in source code: reads SEED_*_PASSWORD from env
 *   or generates random one-time temporary passwords and prints them locally.
 */

import crypto from "node:crypto";
import zlib from "node:zlib";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY || SUPABASE_URL.includes("your-project-id")) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Configure .env.local first."
  );
  process.exit(1);
}

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force-demo")) {
  console.error("Refusing to seed demo data in production without --force-demo.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const INSTITUTION_ID = "11111111-1111-1111-1111-111111111111";

function generateTempPassword() {
  return `Cf-${crypto.randomBytes(9).toString("base64url")}9!`;
}

function createSolidPng(r, g, b) {
  const width = 64;
  const height = 48;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const px = rowStart + 1 + x * 4;
      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const byte of buf) {
      c ^= byte;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, "ascii");
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crcBuf]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const DEMO_USERS = [
  {
    email: "aarav.student@campusfix.demo",
    password: process.env.SEED_STUDENT_PASSWORD || generateTempPassword(),
    full_name: "Aarav Sharma (Demo Student)",
    role: "student",
  },
  {
    email: "priya.student@campusfix.demo",
    password: process.env.SEED_STUDENT_PASSWORD || generateTempPassword(),
    full_name: "Priya Verma (Demo Student)",
    role: "student",
  },
  {
    email: "ramesh.staff@campusfix.demo",
    password: process.env.SEED_STAFF_PASSWORD || generateTempPassword(),
    full_name: "Ramesh Kumar (Demo Staff)",
    role: "staff",
  },
  {
    email: "anita.admin@campusfix.demo",
    password: process.env.SEED_ADMIN_PASSWORD || generateTempPassword(),
    full_name: "Dr. Anita Deshmukh (Demo Admin)",
    role: "admin",
  },
];

async function ensureUser(u) {
  const { data: list } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const existing = list?.users?.find((x) => x.email === u.email);
  let userId = existing?.id;

  if (!userId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { full_name: u.full_name },
    });
    if (error) throw error;
    userId = data.user.id;
  } else {
    await supabase.auth.admin.updateUserById(userId, { password: u.password });
  }

  await supabase.from("profiles").upsert({
    id: userId,
    full_name: u.full_name,
    institution_id: INSTITUTION_ID,
    preferred_language: "en",
  });

  await supabase.from("user_roles").upsert({
    user_id: userId,
    role: u.role,
    institution_id: INSTITUTION_ID,
  });

  return userId;
}

const SAMPLE_ISSUES = [
  ["Projector not working in Room 204", "The overhead projector flickers and shuts off after 2 minutes during lectures, affecting final-year classes.", "33333333-3333-3333-3333-333333333303", "22222222-2222-2222-2222-222222222203", "44444444-4444-4444-4444-444444444402", "2nd Floor", "Room 204", "Near East Stairs", "high", "in_progress"],
  ["Water leakage near the library entrance", "Continuous pipe leakage near the main reading room threshold is making the tile floor slippery.", "33333333-3333-3333-3333-333333333302", "22222222-2222-2222-2222-222222222202", "44444444-4444-4444-4444-444444444403", "Ground Floor", "Main Lobby", "Near Issue Counter", "high", "assigned"],
  ["Broken chairs in Seminar Hall", "Six student chairs in rows D and E have detached armrests and loose bolts.", "33333333-3333-3333-3333-333333333304", "22222222-2222-2222-2222-222222222204", "44444444-4444-4444-4444-444444444405", "1st Floor", "Main Hall", "Row D & E", "medium", "under_review"],
  ["Unstable Wi-Fi in Computer Lab 3", "Packet loss above 40% during practical exams; access point keeps disconnecting.", "33333333-3333-3333-3333-333333333303", "22222222-2222-2222-2222-222222222203", "44444444-4444-4444-4444-444444444404", "2nd Floor", "Lab 3", "North Wing", "critical", "in_progress"],
  ["Elevator unavailable in Academic Block A", "Main passenger lift has been stuck on floor 1 since yesterday morning, blocking wheelchair access.", "33333333-3333-3333-3333-333333333309", "22222222-2222-2222-2222-222222222204", "44444444-4444-4444-4444-444444444401", "All Floors", "Lift Shaft 1", "Main Atrium", "critical", "assigned"],
  ["Drinking water dispenser malfunction", "RO water cooler on the 1st floor dispenses warm unfiltered water and leaks from the tray.", "33333333-3333-3333-3333-333333333306", "22222222-2222-2222-2222-222222222202", "44444444-4444-4444-4444-444444444401", "1st Floor", "Corridor", "Near Washroom", "high", "awaiting_verification"],
  ["Damaged wheelchair access ramp railing", "Left support handrail along the ramp entrance is loose and poses a safety hazard.", "33333333-3333-3333-3333-333333333309", "22222222-2222-2222-2222-222222222204", "44444444-4444-4444-4444-444444444402", "Ground Floor", "South Ramp", "Main Gate Path", "critical", "resolved"],
  ["Flickering tube lights in Reading Room", "Four overhead LED battens blink continuously in the quiet study bay.", "33333333-3333-3333-3333-333333333301", "22222222-2222-2222-2222-222222222201", "44444444-4444-4444-4444-444444444403", "2nd Floor", "Quiet Zone", "West Windows", "medium", "resolved"],
  ["Overflowing waste bins behind Canteen", "Trash bins near the back exit have not been cleared for two days.", "33333333-3333-3333-3333-333333333305", "22222222-2222-2222-2222-222222222205", "44444444-4444-4444-4444-444444444408", "Ground Floor", "Service Yard", "Back Gate", "high", "resolved"],
  ["Hostel corridor ceiling fan making loud noise", "Bearing noise in ceiling fan outside rooms 310–314 disturbs evening study hours.", "33333333-3333-3333-3333-333333333307", "22222222-2222-2222-2222-222222222201", "44444444-4444-4444-4444-444444444406", "3rd Floor", "Wing B", "Room 312", "low", "submitted"],
  ["Unhygienic washroom tap & lock broken", "Second floor girls washroom stall 2 latch is broken and tap sprays sideways.", "33333333-3333-3333-3333-333333333305", "22222222-2222-2222-2222-222222222205", "44444444-4444-4444-4444-444444444407", "2nd Floor", "Washroom B", "East Corridor", "high", "in_progress"],
  ["Pothole on pathway to Hostel Gate", "Deep waterlogged depression on the paved walkway causes students to trip at night.", "33333333-3333-3333-3333-333333333308", "22222222-2222-2222-2222-222222222204", "44444444-4444-4444-4444-444444444406", "Outdoor", "Pathway", "Main Hostel Walk", "high", "under_review"],
];

async function run() {
  console.log("Seeding CampusFix demo environment...");
  const userIds = [];
  for (const u of DEMO_USERS) {
    const id = await ensureUser(u);
    userIds.push({ ...u, id });
  }

  console.log("\nTemporary Demo Credentials (local development only — do not commit):");
  for (const u of userIds) {
    console.log(`  [${u.role.toUpperCase()}] ${u.email} / ${u.password}`);
  }

  const existingIssues = await supabase
    .from("issues")
    .select("id", { count: "exact", head: true });
  if ((existingIssues.count ?? 0) >= 12) {
    console.log("\nDemo issues already exist. Skipping duplicate seed insertion.");
    return;
  }

  const student1 = userIds[0].id;
  const student2 = userIds[1].id;
  const staffId = userIds[2].id;
  const adminId = userIds[3].id;

  // Upload sample report & resolution placeholder evidence images to Storage
  const beforePath = `${student1}/demo-before.png`;
  const afterPath = `${staffId}/demo-after.png`;
  await supabase.storage
    .from("issue-evidence")
    .upload(beforePath, createSolidPng(180, 83, 9), {
      contentType: "image/png",
      upsert: true,
    });
  await supabase.storage
    .from("issue-evidence")
    .upload(afterPath, createSolidPng(4, 120, 87), {
      contentType: "image/png",
      upsert: true,
    });

  const { data: locations } = await supabase
    .from("locations")
    .select("id, latitude, longitude");
  const locMap = new Map((locations ?? []).map((l) => [l.id, l]));

  for (let idx = 0; idx < 36; idx++) {
    const tpl = SAMPLE_ISSUES[idx % SAMPLE_ISSUES.length];
    const [baseTitle, desc, catId, deptId, locId, floor, room, landmark, priority, status] =
      tpl;
    const loc = locMap.get(locId);
    const createdDaysAgo = Math.max(0, 35 - idx);
    const createdAt = new Date(Date.now() - createdDaysAgo * 86400000).toISOString();
    const resolvedAt =
      status === "resolved"
        ? new Date(Date.now() - Math.max(0, createdDaysAgo - 2) * 86400000).toISOString()
        : null;
    const dueDate = new Date(
      Date.now() + (idx % 5 === 0 ? -1 : 3) * 86400000
    ).toISOString();

    const suffix = idx >= SAMPLE_ISSUES.length ? ` (Unit #${idx + 1})` : "";
    const { data: inserted, error } = await supabase
      .from("issues")
      .insert({
        reference_number: "",
        reporter_id: idx % 2 === 0 ? student1 : student2,
        institution_id: INSTITUTION_ID,
        title: `${baseTitle}${suffix}`,
        description: desc,
        category_id: catId,
        department_id: deptId,
        location_id: locId,
        floor,
        room_number: room,
        landmark,
        latitude: loc?.latitude ?? 23.2156,
        longitude: loc?.longitude ?? 77.4085,
        priority,
        status,
        hide_reporter_identity: idx % 4 === 0,
        due_date: dueDate,
        created_at: createdAt,
        resolved_at: resolvedAt,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Failed inserting seed issue:", error.message);
      continue;
    }

    const issueId = inserted.id;
    await supabase.from("issue_history").insert({
      issue_id: issueId,
      previous_status: null,
      new_status: "submitted",
      changed_by: idx % 2 === 0 ? student1 : student2,
      note: "Initial student report submitted",
      created_at: createdAt,
    });

    if (idx < 6) {
      await supabase.from("issue_images").insert({
        issue_id: issueId,
        storage_path: beforePath,
        image_type: "report",
        uploaded_by: student1,
      });
    }

    if (
      status === "assigned" ||
      status === "in_progress" ||
      status === "awaiting_verification" ||
      status === "resolved"
    ) {
      await supabase.from("issue_assignments").insert({
        issue_id: issueId,
        assigned_to: staffId,
        assigned_by: adminId,
      });
      await supabase.from("issue_history").insert({
        issue_id: issueId,
        previous_status: "submitted",
        new_status: status,
        changed_by: status === "assigned" ? adminId : staffId,
        note:
          status === "resolved"
            ? "Repair completed and verified by original reporter."
            : "Assigned to maintenance team for inspection.",
      });
    }

    if (status === "resolved" || status === "awaiting_verification") {
      await supabase.from("issue_images").insert({
        issue_id: issueId,
        storage_path: afterPath,
        image_type: "resolution",
        uploaded_by: staffId,
      });
    }

    await supabase.from("issue_votes").insert({ issue_id: issueId, user_id: student1 });
    if (idx % 2 === 0) {
      await supabase.from("issue_votes").insert({ issue_id: issueId, user_id: student2 });
    }

    if (idx < 8) {
      await supabase.from("comments").insert({
        issue_id: issueId,
        user_id: idx % 2 === 0 ? student2 : staffId,
        content:
          idx % 2 === 0
            ? "Facing the exact same issue during afternoon lectures."
            : "Inspection scheduled with campus maintenance team.",
      });
    }

    if (status === "resolved") {
      await supabase.from("feedback").insert({
        issue_id: issueId,
        user_id: idx % 2 === 0 ? student1 : student2,
        rating: idx % 3 === 0 ? 5 : 4,
        comment: "Promptly fixed and verified.",
      });
    }
  }

  console.log("\nDemo seed completed successfully (4 demo accounts, 36 sample issues).");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
