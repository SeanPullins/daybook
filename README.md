# Daybook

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

## Lifetime campaign

The optional game mode now includes a 12-title cosmetic campaign collection. Earn one star for each completed chore target, habit target and reflection, and one extra star when the deterministic daily side quest is completed (maximum four stars per day). Completing the three weekly arena missions grants five stars once per week. Stars are calculated from saved records; weekly XP and levels still reset every Monday. Earned cosmetics are retained when equipped or earned during normal diary updates, and can be changed freely in Game → Campaign collection. There are no purchases, randomized rewards, streak penalties, or rewards based on calories, weight, sleep, or exercise volume. The arena counts distinct days of routine work and reflection, not workout intensity.
