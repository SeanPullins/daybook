# Mission Possible (formerly Daybook)

A mobile-friendly daily behavior tracker with monthly weight check-ins, optional descriptive projections and personal goals.

## Deploy to GitHub Pages

1. Create a new public GitHub repository (for example, `daybook`).
2. Upload the contents of this folder directly to its root, including `index.html`, `daybook.js`, `daybook.css`, and `favicon.svg`. Commit the files to `main`.
3. Open **Settings → Pages**, under **Build and deployment** select **Deploy from a branch** and choose **main / (root)**. Save.
4. Wait for GitHub to deploy. The Pages settings screen will show the live URL.

All build output is already included, so no build workflow or backend is required. You can open index.html locally to try the app, but use an HTTPS site for persistent browser functionality.

## Privacy and switching from Daybook's private site

Daily entries are stored locally in the browser's localStorage. The GitHub repository contains only generic application code, never your diary. The hosted public app starts empty for each browser and does not sync across devices. Do not commit exported diary JSON. Export backups in Settings. To transfer entries from the private Daybook site, export there and use **Import Daybook backup** in this version. Matching dates are replaced on import after confirmation.

## Development

Source files are in `src/`. Change the design using `daybook.css`. To rebuild JavaScript: run `npm install` and `npm run build` using Node.js 22+. Commit the rebuilt `daybook.js`.

## Weight forecasting

Use the first of each month for a recorded weight. At least three monthly check-ins over at least 55 days are required for an estimate. The model uses observed monthly trends, weighting intervals by similarities in logged movement, sleep, steps, and routine when enough entries exist. It does not calculate calorie-deficit-based weight loss. Estimates and illustrative ranges are not medical recommendations or deadlines. Unreliable or unusually large trends are withheld. Weight and calorie logging can be disabled in Settings.

## Game mode and themes

Choose from 28 light and dark color themes in Settings. Weekly mini-missions are achievement milestones, independent of the XP score. Game mode uses performance scoring: on-time wake-up (30 XP, half within the configurable grace window), chore target (30 XP, proportional), habit target (20 XP, proportional), activity or rest check-in (10 XP), and reflection (10 XP). Default targets: 7:30 AM with 15-minute grace, 3 chores, 2 habits. Adjust them in Goals. Missed goals reduce the daily grade and available XP; earned XP from other dates is not permanently deducted. A fresh weekly season begins every Monday (local calendar date). Active level and season XP reset, while the lifetime XP, badges and past-season archive are preserved. Level 2 unlocks at 50 XP; subsequent levels require 25 additional XP each. A first-of-month weight check-in grants a fixed 200 XP once per month, independent of weight or weight change. Eight extra default tasks are added to existing checklists once; the task library has 27 selectable ideas across Home, Focus, Family and Personal. Target changes apply to today and subsequent records; historical scoring plans are retained. Older entries are migrated to the new scoring rules. No XP is based on weight changes, calorie totals, exercise volume, or dietary restrictions. Turn off game mode any time in Settings.


## Apple Health (optional file import)

GitHub Pages cannot request native HealthKit permissions. In Daybook Settings → Apple Health, choose a date range and select an Apple Health export ZIP or export.xml from the iPhone Health app (profile → Export All Health Data → Save to Files). Review the preview, then import to fill blank steps, sleep, and workout-duration fields. Data is processed in the browser and only the aggregate fields are retained locally. Weight, calorie intake, medical records, and other data are not imported. Existing entries are preserved. Export totals are approximate: steps use the largest single-source daily estimate, overlapping sleep and workouts are merged, and workout elapsed time may include pauses. Native live syncing would require an iOS app with HealthKit permissions. Very large exports may exceed browser memory limits.

## Street reputation

The optional game mode now includes a 12-title street reputation ladder. Earn one rep for each completed chore target, habit target and reflection, and one extra rep when the deterministic daily side job is completed (maximum four rep per day). Completing the three weekly operation missions grants five rep once per week. Rep is calculated from saved records; weekly XP and levels still reset every Monday. Earned cosmetics are retained when equipped or earned during normal diary updates, and can be changed freely in Career → Reputation ladder. There are no purchases, randomized rewards, streak penalties, or rewards based on calories, weight, sleep, or exercise volume. The arena counts distinct days of routine work and reflection, not workout intensity.


## Control center and bonus XP

Today now uses a combined level / Rep / daily-score header, a quick morning check-in, and separate Missions and Daily Log views. Score breakdown can be expanded. The optional 5:30 bonus is 25 XP for a wake time in the 5:00–5:30 AM window plus at least seven logged hours of sleep; waking earlier earns no additional bonus, and missing it does not deduct points. Turn it off in Goals. The normal configurable wake target retains its regular 30/15/0 XP values. A routine combo grants 20 XP for meeting the chore target, habit target, and reflection on the same day. Bonuses are separate from the base daily grade and calculated once per date; old scoring plans on past entries are preserved. Both bonuses reset with active weekly XP each Monday. No bonus depends on weight or food intake.

## Daily priorities
Today puts a quick planner ahead of the game HUD. Set up to three priorities, edit or check them off, or explicitly carry over unfinished tasks from the previous day. The matching enabled "Plan today's top priorities" and "Finish one priority task" habits are automatically checked when appropriate, using the existing routine score; independently checked habits are preserved. History displays priority completions. Priorities, like all diary data, stay on the device.

## Reviewed XP deductions
An optional end-of-day review can subtract 5 XP per missed household chore target (maximum 15 XP), plus 5 XP per explicitly selected unfinished non-health priority (maximum 15 XP). No deductions happen until a review is confirmed. The review can be edited, undone or set to a flex day. A review only counts non-health commitments; health logs and an unlogged day never trigger losses. The weekly ledger applies deductions in date order, capped by the balance available that day, so the weekly level may decrease but the balance cannot go negative and unapplied losses do not carry forward. Lifetime earned XP and reputation are preserved. Corrected completions reduce deductions, and edits that would increase an existing deduction reopen the review for confirmation. New review controls can be disabled in Goals.

## Running daily calorie log
Open Daily Log → Calorie intake to add individual calorie amounts and optional meal/food labels. The running total updates and saves after each addition. Entries can be edited or removed, and the calorie log can be marked complete and reopened. Previous single-number totals appear as a preserved editable entry. The daily total remains available to History and backups. Calorie entries and completion remain separate from XP and never trigger calorie targets or point changes.

## Reported calories eaten vs. burned
Daily Log groups the intake ledger with a manually entered cumulative total energy expenditure (resting + active), and displays the neutral difference (eaten minus burned). Mark both logs complete when the day's data is final. History and Forecast include 7-day, 30-day and month-to-date totals using only days with both completed logs. Partial days are excluded rather than extrapolated. The energy totals are contextual information for the existing measured-weight forecast; they are not converted into pounds or tied to XP, target calorie levels or exercise goals. The burn log is a manual estimate, not a new live Apple Health connection.

## App name and updates
Mission Possible keeps the original Daybook URL and browser storage key, so existing diary entries and backups remain compatible. Use the refresh icon in the header or Settings → App updates to check the build manifest and reload with a fresh URL. Refresh is disabled when diary changes have not been saved. Increment `version.json` build number for each release and commit updated assets; GitHub Pages needs a short time to publish them.
