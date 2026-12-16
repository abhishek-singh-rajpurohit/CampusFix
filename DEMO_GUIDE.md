# CampusFix — Judge Demonstration Guide

**Recommended Demo Duration:** 4–5 minutes

## 1. Landing Page & Accessibility First (45 seconds)
1. Open `/` and highlight the hero split layout: clear value proposition (**"Your campus. Your voice. Real change."**) paired with the **Illustrative Campus Map Preview** showing active issue markers and a mini timeline.
2. Click **`EN | हिंदी`** in the navbar to switch the entire interface into Hindi (`Noto Sans Devanagari`) without layout shifts, then switch back to English (or keep Hindi to demonstrate).
3. Open **Accessibility Controls** (`A- / A / A+`, Light / Dark / High Contrast, and **Lite / Low-Data Mode**) to show WCAG 2.2 AA and slow-internet readiness for Indian campuses.

## 2. Live Discovery & Campus Map (45 seconds)
1. Open `/explore`: filter by category/building/status, switch between **Grid** and **List**, and click **"I'm affected too"** on an existing report (enforced to 1 vote per user by PostgreSQL).
2. Open `/map`: demonstrate color-coded building markers, live geocoding search (`/api/geocode`), OpenStreetMap attribution, and **Accessible List View** (automatic under Low-Data Mode).

## 3. Guided 5-Step Reporting & Duplicate Prevention (60 seconds)
1. Sign in as a Student (using the temporary student credential saved in Git-ignored `.seed-credentials.local.json` after running `npm run seed:dev`) and open `/report`.
2. **Step 1:** Type *"Projector flickering in Room 204"* — show the **rule-based Smart Classification suggestion** (`Internet & IT` → `IT & Network Support`).
3. **Step 2:** Select *Academic Block B*, enter Floor/Room, and pick location on the map.
4. **Step 3:** Attach a photo — explain automatic client-side WebP compression & EXIF privacy stripping.
5. **Step 4:** Show **Smart Duplicate Detection** (`pg_trgm` similarity) allowing the student to support an existing report instead of duplicating work, or continue if distinct.
6. **Step 5:** Toggle *"Hide my name from other students"* and submit to receive a unique **`CF-2026-XXXX`** reference ID.

## 4. Admin Assignment, Staff Repair & Reporter Verification (60 seconds)
1. Open `/admin` as Administrator: inspect KPI cards, assign department & maintenance staff, set target date, or export CSV.
2. Open `/staff` as Maintenance Staff: start work, add a progress note, upload a **completion photograph**, and click **Request Reporter Verification**.
3. Return to the issue page as the original Student: show the **Before & After Comparison**, click **"Yes, the issue is resolved"** (with star rating) or demonstrate reopening with a reason.

## 5. Transparency & Campus Health Score (30 seconds)
1. Open `/analytics`: filter by date range (`Last 7 / 30 / 90 Days`), inspect Recharts visuals + accessible table summary, and point out the explainable **Campus Health Score (0–100)** formula.
